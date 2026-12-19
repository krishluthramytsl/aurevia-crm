-- Existing decisions remain intact. New declines require candidate-facing feedback.
alter table public.job_applications add constraint decline_reason_required
  check (status <> 'Declined' or coalesce(feedback,'') ~ '[^[:space:]]') not valid;

create table public.job_alerts (
  id uuid primary key default gen_random_uuid(),
  candidate uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null default '' check(length(title)<=100),
  location text not null default '' check(length(location)<=100),
  employment_type text not null default '' check(employment_type in ('','fulltime','contract','contract_to_hire')),
  check (trim(title || location || employment_type)<>'')
);
create unique index job_alert_filters on public.job_alerts(candidate,lower(title),lower(location),employment_type);
alter table public.job_alerts enable row level security;
revoke all on public.job_alerts from public,anon,authenticated;
grant select,delete,insert(title,location,employment_type) on public.job_alerts to authenticated;
create policy own_alerts on public.job_alerts for all to authenticated
  using(candidate=auth.uid() and app_private.current_role()='user')
  with check(candidate=auth.uid() and app_private.current_role()='user');

create function app_private.notify_job_alerts() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.status<>'open' or new.openings=0 or new.public_summary is null then return new; end if;
  if tg_op='UPDATE' and old.status='open' and old.openings>0 and old.public_summary is not null
    then return new; end if;
  insert into public.notifications(profile_id,title,body,link)
    select distinct a.candidate,'New job match',new.title,'/jobs?job='||new.id::text
    from public.job_alerts a join public.profiles p on p.id=a.candidate
    where p.active and p.role='user'
      and strpos(lower(new.title),lower(a.title))>0
      and strpos(lower(coalesce(new.location,'')),lower(a.location))>0
      and (a.employment_type='' or a.employment_type=new.employment_type)
      and not exists (select 1 from public.job_applications b
        where b.job_id=new.id and b.applicant=a.candidate);
  return new;
end $$;
revoke all on function app_private.notify_job_alerts() from public,anon,authenticated;
create trigger job_alerts_on_publish after insert or update of public_summary,status,openings
  on public.job_orders for each row execute function app_private.notify_job_alerts();
