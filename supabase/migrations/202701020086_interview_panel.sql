-- Item 155: interviews depth. slots (interview_slots) and scorecards
-- (interview_scorecards) already exist. Add interviewers (panel).
-- calendar_connections, video_rooms, recordings stay deferred (external
-- calendar / video infra).

create table if not exists public.interview_panel (
  interview_id uuid not null references public.interviews(id) on delete cascade,
  member uuid not null references public.profiles(id) on delete cascade,
  panel_role text not null default 'panelist' check (panel_role in ('lead','panelist','observer')),
  confirmed boolean not null default false,
  primary key (interview_id, member)
);

alter table public.interview_panel enable row level security;
grant select, insert, update, delete on public.interview_panel to authenticated;
create policy interview_panel_staff on public.interview_panel for all to authenticated
  using (coalesce(app_private.current_role() in ('admin','super_admin'), false))
  with check (coalesce(app_private.current_role() in ('admin','super_admin'), false));
