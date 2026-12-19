-- Credit Wallets & Ledger: internal, no payment gateway. Staff create named credit
-- wallets of a given kind and adjust their balance. Every adjustment is recorded in
-- an append-only ledger with the resulting balance for audit.

-- A named pool of internal credits of one kind.
create table if not exists public.credit_wallets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  kind text not null check (kind in ('unlock', 'message', 'assessment', 'boost', 'ai')),
  balance int not null default 0 check (balance >= 0),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.credit_wallets enable row level security;

drop policy if exists credit_wallets_select on public.credit_wallets;
create policy credit_wallets_select on public.credit_wallets for select
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));

drop policy if exists credit_wallets_insert on public.credit_wallets;

drop policy if exists credit_wallets_update on public.credit_wallets;

-- Append-only record of every balance change on a wallet.
create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid not null references public.credit_wallets(id) on delete restrict,
  delta int not null check (delta <> 0),
  reason text,
  balance_after int not null check (balance_after >= 0),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.credit_ledger enable row level security;

drop policy if exists credit_ledger_select on public.credit_ledger;
create policy credit_ledger_select on public.credit_ledger for select
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));

drop policy if exists credit_ledger_insert on public.credit_ledger;

drop policy if exists credit_ledger_update on public.credit_ledger;

-- Staff create a wallet.
create or replace function public.create_wallet(p_name text, p_kind text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare
  r public.account_role := app_private.current_role();
  v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.credit_wallets (name, kind, created_by)
    values (p_name, p_kind, auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'wallet.created', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.create_wallet(text, text) from public, anon;
grant execute on function public.create_wallet(text, text) to authenticated;

-- Staff adjust a wallet's balance. Rejects a change that would drive the balance
-- below zero. Records a ledger row with the resulting balance.
create or replace function public.adjust_credits(p_wallet uuid, p_delta int, p_reason text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare
  r public.account_role := app_private.current_role();
  v_balance int;
  v_new int;
  v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_delta is null or p_delta = 0 then raise exception 'Nonzero delta required'; end if;
  select balance into v_balance from public.credit_wallets where id = p_wallet for update;
  if not found then raise exception 'Wallet not found'; end if;
  v_new := v_balance + p_delta;
  if v_new < 0 then raise exception 'Insufficient balance'; end if;
  update public.credit_wallets set balance = v_new where id = p_wallet;
  insert into public.credit_ledger (wallet_id, delta, reason, balance_after, created_by)
    values (p_wallet, p_delta, p_reason, v_new, auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'credits.adjusted', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.adjust_credits(uuid, int, text) from public, anon;
grant execute on function public.adjust_credits(uuid, int, text) to authenticated;

-- Only the audited functions can write these tables.
revoke all on public.credit_wallets, public.credit_ledger from public, anon, authenticated;
grant select on public.credit_wallets, public.credit_ledger to authenticated;
