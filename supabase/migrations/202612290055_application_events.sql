-- Append-only audit of application status changes (data rule: application events
-- are immutable). Written only by trigger; no UPDATE/DELETE ever.
create table if not exists public.application_events (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null,
  applicant uuid not null,
  status text not null,
  revision int,
  actor uuid default auth.uid(),
  created_at timestamptz not null default now(),
  foreign key (job_id, applicant) references public.job_applications(job_id, applicant) on delete cascade
);
create index if not exists application_events_app on public.application_events(job_id, applicant, created_at);

alter table public.application_events enable row level security;
revoke all on public.application_events from public, anon, authenticated;
grant select on public.application_events to authenticated;
create policy ae_read on public.application_events for select to authenticated
  using (app_private.current_role() in ('admin','super_admin') or applicant = auth.uid());

-- Append-only guard: block UPDATE and DELETE for everyone.
create or replace function public.application_events_noupdate() returns trigger
  language plpgsql as $$ begin raise exception 'application_events is append-only'; end $$;
drop trigger if exists application_events_noupd on public.application_events;
create trigger application_events_noupd before update or delete on public.application_events
  for each row execute function public.application_events_noupdate();

-- Log inserts and status changes from job_applications.
create or replace function public.log_application_event() returns trigger
  language plpgsql security definer set search_path='' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.application_events(job_id, applicant, status, revision)
    values (new.job_id, new.applicant, new.status, new.revision);
  end if;
  return new;
end $$;
drop trigger if exists log_application_event_ins on public.job_applications;
drop trigger if exists log_application_event_upd on public.job_applications;
create trigger log_application_event_ins after insert on public.job_applications
  for each row execute function public.log_application_event();
create trigger log_application_event_upd after update on public.job_applications
  for each row execute function public.log_application_event();
