-- Social: company pages (branding), followers, and updates.
create table if not exists public.company_pages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 160),
  about text check (length(about) <= 4000),
  website text check (length(website) <= 300),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists company_pages_name_idx on public.company_pages (name);

create table if not exists public.company_followers (
  company_id uuid not null references public.company_pages(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (company_id, profile_id)
);

create table if not exists public.company_updates (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.company_pages(id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists company_updates_company_idx on public.company_updates (company_id, created_at desc);

alter table public.company_pages enable row level security;
alter table public.company_followers enable row level security;
alter table public.company_updates enable row level security;
revoke all on public.company_pages, public.company_followers, public.company_updates from anon, authenticated;
grant select on public.company_pages to authenticated;
grant select, insert, delete on public.company_followers to authenticated;
grant select on public.company_updates to authenticated;

-- Everyone signed in can read pages + updates; only staff create them (via RPC).
drop policy if exists company_pages_select on public.company_pages;
create policy company_pages_select on public.company_pages for select to authenticated using (true);
drop policy if exists company_updates_select on public.company_updates;
create policy company_updates_select on public.company_updates for select to authenticated using (true);

drop policy if exists company_followers_select on public.company_followers;
create policy company_followers_select on public.company_followers for select to authenticated using (true);
drop policy if exists company_followers_insert on public.company_followers;
create policy company_followers_insert on public.company_followers for insert to authenticated with check (profile_id = (select auth.uid()));
drop policy if exists company_followers_delete on public.company_followers;
create policy company_followers_delete on public.company_followers for delete to authenticated using (profile_id = (select auth.uid()));

create or replace function public.create_company_page(p_name text, p_about text, p_website text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.company_pages (name, about, website, created_by)
    values (p_name, nullif(p_about, ''), nullif(p_website, ''), auth.uid()) returning id into v_id;
  return v_id;
end;
$function$;
grant execute on function public.create_company_page(text, text, text) to authenticated;

create or replace function public.post_company_update(p_company uuid, p_body text)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.company_updates (company_id, body) values (p_company, p_body);
  -- Notify followers of the new update.
  insert into public.notifications (profile_id, title, body, link)
    select f.profile_id, 'Company update', left(p_body, 140), '/portal/companies'
    from public.company_followers f where f.company_id = p_company;
end;
$function$;
grant execute on function public.post_company_update(uuid, text) to authenticated;

create or replace function public.toggle_company_follow(p_company uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if exists (select 1 from public.company_followers where company_id = p_company and profile_id = auth.uid()) then
    delete from public.company_followers where company_id = p_company and profile_id = auth.uid();
  else
    insert into public.company_followers (company_id, profile_id) values (p_company, auth.uid());
  end if;
end;
$function$;
grant execute on function public.toggle_company_follow(uuid) to authenticated;

create or replace function public.list_companies()
returns table (id uuid, name text, about text, website text, followers bigint, following boolean)
language sql security definer set search_path to ''
as $function$
  select c.id, c.name, c.about, c.website,
    (select count(*) from public.company_followers f where f.company_id = c.id),
    exists (select 1 from public.company_followers f where f.company_id = c.id and f.profile_id = auth.uid())
  from public.company_pages c
  order by c.name;
$function$;
grant execute on function public.list_companies() to authenticated;
