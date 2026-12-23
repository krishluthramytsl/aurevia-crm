-- DPDP right to erasure: candidates request account deletion; staff action it.
create table if not exists public.deletion_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  reason text check (length(reason) <= 1000),
  status text not null default 'pending' check (status in ('pending','actioned','rejected')),
  created_at timestamptz not null default now(),
  unique (profile_id)
);

alter table public.deletion_requests enable row level security;
revoke all on public.deletion_requests from anon, authenticated;
grant select, insert on public.deletion_requests to authenticated;

drop policy if exists deletion_select on public.deletion_requests;
create policy deletion_select on public.deletion_requests for select to authenticated
  using (profile_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'), false));

drop policy if exists deletion_insert_own on public.deletion_requests;
create policy deletion_insert_own on public.deletion_requests for insert to authenticated
  with check (profile_id = (select auth.uid()));

-- Staff set the outcome (no candidate update path).
create or replace function public.set_deletion_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('pending','actioned','rejected') then raise exception 'Invalid status'; end if;
  update public.deletion_requests set status = p_status where id = p_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'deletion.' || p_status, p_id);
end;
$function$;
grant execute on function public.set_deletion_status(uuid, text) to authenticated;
