-- Per-staff dismissal of insight nudges. A dismissal hides that nudge for the
-- dismissing staff member for 7 days (enforced in the query).
create table if not exists public.insight_dismissals (
  id uuid primary key default gen_random_uuid(),
  staff_id uuid not null references public.profiles(id) on delete cascade,
  nudge_key text not null,
  created_at timestamptz not null default now()
);
create index if not exists insight_dismissals_staff_idx on public.insight_dismissals(staff_id);

alter table public.insight_dismissals enable row level security;

drop policy if exists insight_dismissals_own_select on public.insight_dismissals;
create policy insight_dismissals_own_select on public.insight_dismissals
  for select using (staff_id = auth.uid() and app_private.current_role() in ('admin','super_admin'));

drop policy if exists insight_dismissals_own_insert on public.insight_dismissals;
create policy insight_dismissals_own_insert on public.insight_dismissals
  for insert with check (staff_id = auth.uid() and app_private.current_role() in ('admin','super_admin'));
