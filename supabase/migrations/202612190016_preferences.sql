create table public.job_preferences (
  candidate uuid primary key references public.profiles on delete cascade,
  title text not null check(length(title)<=100),
  location text not null check(length(location)<=100),
  employment_type text not null check(employment_type in ('','fulltime','contract','contract_to_hire')),
  work_mode text not null check(work_mode in ('','Remote','Hybrid','On-site')),
  annual_ctc bigint check(annual_ctc between 0 and 9999999999),
  notice_days int check(notice_days between 0 and 365),
  relocate boolean not null
);
alter table public.job_preferences enable row level security;
revoke all on public.job_preferences from public,anon,authenticated;
grant select,insert,update on public.job_preferences to authenticated;
create policy own_preferences on public.job_preferences for all to authenticated
  using(candidate=auth.uid() and app_private.current_role()='user')
  with check(candidate=auth.uid() and app_private.current_role()='user');
