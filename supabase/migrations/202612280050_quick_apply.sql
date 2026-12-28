-- Blue-collar / phone-first quick apply: no CV, no account, no email. Captures a
-- short profile the staff desk follows up on.
create table if not exists public.quick_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  phone text not null check (length(trim(phone)) between 5 and 30),
  role_wanted text check (length(role_wanted) <= 120),
  city text check (length(city) <= 120),
  skills text check (length(skills) <= 500),
  work_auth text check (length(work_auth) <= 60),
  status text not null default 'new' check (status in ('new','contacted','closed')),
  created_at timestamptz not null default now()
);
alter table public.quick_applications enable row level security;
revoke all on public.quick_applications from public, anon, authenticated;
grant select, update on public.quick_applications to authenticated;

create policy qa_staff_all on public.quick_applications for all to authenticated
  using (app_private.current_role() in ('admin','super_admin'))
  with check (app_private.current_role() in ('admin','super_admin'));

-- Public submit, rate-limited to 3 / phone / hour.
create or replace function public.submit_quick_apply(
  p_name text, p_phone text, p_role text, p_city text, p_skills text, p_work_auth text
) returns void language plpgsql security definer set search_path='' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(trim(p_phone), 0));
  if (select count(*) from public.quick_applications
      where phone = trim(p_phone) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Limit reached';
  end if;
  insert into public.quick_applications(name, phone, role_wanted, city, skills, work_auth)
  values (
    trim(p_name), trim(p_phone),
    nullif(trim(coalesce(p_role,'')), ''),
    nullif(trim(coalesce(p_city,'')), ''),
    nullif(trim(coalesce(p_skills,'')), ''),
    nullif(trim(coalesce(p_work_auth,'')), '')
  );
end $$;
revoke all on function public.submit_quick_apply(text,text,text,text,text,text) from public;
grant execute on function public.submit_quick_apply(text,text,text,text,text,text) to anon, authenticated;
