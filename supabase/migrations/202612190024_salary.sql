-- Salary insights: candidates submit pay data points; staff moderate; published rows feed aggregates.
create table if not exists public.salary_reports (
  id uuid primary key default gen_random_uuid(),
  submitter uuid references public.profiles(id),
  role_title text not null check (length(role_title) between 1 and 160),
  company text check (length(company) <= 160),
  city text check (length(city) <= 120),
  ctc numeric not null check (ctc >= 0 and ctc <= 100000000),
  experience_years numeric check (experience_years >= 0 and experience_years <= 60),
  status text not null default 'pending' check (status in ('pending','published','rejected')),
  created_at timestamptz not null default now()
);

alter table public.salary_reports enable row level security;

drop policy if exists salary_select on public.salary_reports;
create policy salary_select on public.salary_reports for select using (
  status = 'published'
  or submitter = (select auth.uid())
  or coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
);

-- Candidate submits a data point (goes to moderation).
create or replace function public.submit_salary(
  p_role text, p_company text, p_city text, p_ctc numeric, p_experience numeric
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Access denied' using errcode = '42501'; end if;
  insert into public.salary_reports (submitter, role_title, company, city, ctc, experience_years)
    values (v_uid, p_role, nullif(p_company, ''), nullif(p_city, ''), p_ctc, p_experience)
    returning id into v_id;
  insert into public.notifications (profile_id, title, body, link)
    select id, 'New salary submission', p_role, '/crm/salaries'
    from public.profiles where role in ('admin','super_admin') and active;
  return v_id;
end;
$function$;
grant execute on function public.submit_salary(text, text, text, numeric, numeric) to authenticated;

-- Staff moderate a submission.
create or replace function public.moderate_salary(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('pending','published','rejected') then raise exception 'Invalid status'; end if;
  update public.salary_reports set status = p_status where id = p_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'salary.' || p_status, p_id);
end;
$function$;
grant execute on function public.moderate_salary(uuid, text) to authenticated;
