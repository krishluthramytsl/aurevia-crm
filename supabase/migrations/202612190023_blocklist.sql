-- Abuse defence: staff-managed blocklist of emails, phones, domains and IPs.
create table if not exists public.blocklist (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('email','phone','domain','ip')),
  value text not null check (length(value) between 1 and 200),
  reason text check (length(reason) <= 400),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (kind, value)
);

alter table public.blocklist enable row level security;

-- Staff-only: this list is operational security data.
drop policy if exists blocklist_select on public.blocklist;
create policy blocklist_select on public.blocklist for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
);

create or replace function public.add_block(p_kind text, p_value text, p_reason text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_kind not in ('email','phone','domain','ip') then raise exception 'Invalid kind'; end if;
  insert into public.blocklist (kind, value, reason, created_by)
    values (p_kind, lower(trim(p_value)), nullif(p_reason, ''), auth.uid())
    on conflict (kind, value) do nothing
    returning id into v_id;
  if v_id is null then raise exception 'Already blocked' using errcode = '23505'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'block.added', v_id);
  return v_id;
end;
$function$;
grant execute on function public.add_block(text, text, text) to authenticated;

create or replace function public.remove_block(p_id uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  delete from public.blocklist where id = p_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'block.removed', p_id);
end;
$function$;
grant execute on function public.remove_block(uuid) to authenticated;

-- Helper for later wiring (signup/apply): is a value blocked?
create or replace function public.is_blocked(p_kind text, p_value text)
returns boolean
language sql security definer set search_path to ''
as $function$
  select exists (select 1 from public.blocklist where kind = p_kind and value = lower(trim(p_value)));
$function$;
grant execute on function public.is_blocked(text, text) to authenticated;
