-- Client contacts: staff manage named people at each client company.
create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  name text not null check (length(name) between 1 and 160),
  email text check (length(email) <= 320),
  phone text check (length(phone) <= 40),
  role text check (length(role) <= 120),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.client_contacts enable row level security;

drop policy if exists client_contacts_select on public.client_contacts;
create policy client_contacts_select on public.client_contacts for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
);

create or replace function public.add_contact(
  p_client uuid, p_name text, p_email text, p_phone text, p_role text
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.client_contacts (client_id, name, email, phone, role, created_by)
    values (p_client, p_name, nullif(p_email, ''), nullif(p_phone, ''), nullif(p_role, ''), auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'contact.added', v_id);
  return v_id;
end;
$function$;
grant execute on function public.add_contact(uuid, text, text, text, text) to authenticated;

create or replace function public.remove_contact(p_id uuid) returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  delete from public.client_contacts where id = p_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'contact.removed', p_id);
end;
$function$;
grant execute on function public.remove_contact(uuid) to authenticated;
