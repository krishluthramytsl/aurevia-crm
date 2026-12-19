-- No foreign keys to mutable source records. A deleted application cannot erase history.
create table public.submission_stage_events (
  event_id bigint generated always as identity primary key,
  submission_id uuid not null,
  previous_stage text,
  stage text not null,
  actor uuid,
  recorded_at timestamptz not null default clock_timestamp(),
  origin text not null check (origin in ('baseline','created','transition'))
);
create index submission_stage_lookup on public.submission_stage_events(submission_id,stage,event_id);
create index submission_cohort_lookup on public.submission_stage_events(recorded_at) where origin='created';
alter table public.submission_stage_events enable row level security;
revoke all on public.submission_stage_events from public, anon, authenticated, service_role;
grant select on public.submission_stage_events to authenticated;
create policy staff_history on public.submission_stage_events for select to authenticated
 using ((select app_private.current_role()) in ('admin','super_admin'));

create function app_private.record_submission_stage() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.submission_stage_events(submission_id,stage,actor,origin)
    values(new.id,new.stage,auth.uid(),'created');
  elsif old.stage is distinct from new.stage then
    insert into public.submission_stage_events(submission_id,previous_stage,stage,actor,origin)
    values(new.id,old.stage,new.stage,auth.uid(),'transition');
  end if;
  return new;
end $$;
revoke all on function app_private.record_submission_stage() from public, anon, authenticated;
create trigger submission_stage_record after insert or update of stage on public.submissions
for each row execute function app_private.record_submission_stage();

-- Apply in one transaction. Existing applications have no reliable earlier stage dates.
insert into public.submission_stage_events(submission_id,stage,origin)
select id,stage,'baseline' from public.submissions;

-- Each lateral lookup finds the first observed visit AFTER the previous milestone.
-- Skipping a stage cannot create fictitious conversions. RLS applies to the caller.
create view public.submission_cohorts with (security_invoker=true) as
select c.submission_id,c.recorded_at as started_at,
       s.event_id is not null as screened, i.event_id is not null as interviewed,
       o.event_id is not null as offered, p.event_id is not null as placed
from public.submission_stage_events c
left join lateral (
 select min(event_id) event_id from public.submission_stage_events
 where submission_id=c.submission_id and stage='screening' and event_id>c.event_id
) s on true
left join lateral (
 select min(event_id) event_id from public.submission_stage_events
 where submission_id=c.submission_id and stage='interview' and event_id>s.event_id
) i on true
left join lateral (
 select min(event_id) event_id from public.submission_stage_events
 where submission_id=c.submission_id and stage='offer' and event_id>i.event_id
) o on true
left join lateral (
 select min(event_id) event_id from public.submission_stage_events
 where submission_id=c.submission_id and stage='placed' and event_id>o.event_id
) p on true
where c.origin='created' and c.stage='submitted';
revoke all on public.submission_cohorts from public, anon, authenticated;
grant select on public.submission_cohorts to authenticated;
-- One snapshot for every step, even when staff move applications concurrently.
create view public.submission_funnel with (security_invoker=true) as
select w.days, count(c.submission_id) submitted,
 count(*) filter (where screened) screened,
 count(*) filter (where interviewed) interviewed,
 count(*) filter (where offered) offered,
 count(*) filter (where placed) placed
from (values (0),(30),(90)) w(days)
left join public.submission_cohorts c
 on w.days=0 or c.started_at >= now() - make_interval(days=>w.days)
group by w.days;
revoke all on public.submission_funnel from public, anon, authenticated;
grant select on public.submission_funnel to authenticated;
