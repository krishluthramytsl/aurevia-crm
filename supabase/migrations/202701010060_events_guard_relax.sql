-- The append-only guard blocked DELETE too, which also blocked deleting a parent
-- job_application (its events cascade-delete). Keep events immutable against
-- UPDATE; allow DELETE so a parent row can still be removed.
drop trigger if exists application_events_noupd on public.application_events;
create trigger application_events_noupd before update on public.application_events
  for each row execute function public.application_events_noupdate();
