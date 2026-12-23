-- Social: interest groups with join/leave.
create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 160),
  about text check (length(about) <= 4000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.group_members (
  group_id uuid not null references public.groups(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, profile_id)
);

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
revoke all on public.groups, public.group_members from anon, authenticated;
grant select on public.groups to authenticated;
grant select, insert, delete on public.group_members to authenticated;

drop policy if exists groups_select on public.groups;
create policy groups_select on public.groups for select to authenticated using (true);
drop policy if exists group_members_select on public.group_members;
create policy group_members_select on public.group_members for select to authenticated using (true);
drop policy if exists group_members_insert on public.group_members;
create policy group_members_insert on public.group_members for insert to authenticated with check (profile_id = (select auth.uid()));
drop policy if exists group_members_delete on public.group_members;
create policy group_members_delete on public.group_members for delete to authenticated using (profile_id = (select auth.uid()));

create or replace function public.create_group(p_name text, p_about text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.groups (name, about, created_by) values (p_name, nullif(p_about, ''), auth.uid()) returning id into v_id;
  return v_id;
end;
$function$;
grant execute on function public.create_group(text, text) to authenticated;

create or replace function public.toggle_group_membership(p_group uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if exists (select 1 from public.group_members where group_id = p_group and profile_id = auth.uid()) then
    delete from public.group_members where group_id = p_group and profile_id = auth.uid();
  else
    insert into public.group_members (group_id, profile_id) values (p_group, auth.uid());
  end if;
end;
$function$;
grant execute on function public.toggle_group_membership(uuid) to authenticated;

create or replace function public.list_groups()
returns table (id uuid, name text, about text, members bigint, joined boolean)
language sql security definer set search_path to ''
as $function$
  select g.id, g.name, g.about,
    (select count(*) from public.group_members m where m.group_id = g.id),
    exists (select 1 from public.group_members m where m.group_id = g.id and m.profile_id = auth.uid())
  from public.groups g
  order by g.name;
$function$;
grant execute on function public.list_groups() to authenticated;
