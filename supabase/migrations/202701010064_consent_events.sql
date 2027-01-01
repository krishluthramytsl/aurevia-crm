-- DPDP consent versioning: one row per consent decision, stamped with the
-- privacy-notice version in force at the time.
create table if not exists public.consent_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('privacy','marketing','discoverable')),
  version text not null,
  granted boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists consent_events_profile_idx on public.consent_events(profile_id);

alter table public.consent_events enable row level security;

-- Owner reads their own consent history.
drop policy if exists consent_self_select on public.consent_events;
create policy consent_self_select on public.consent_events
  for select using (profile_id = auth.uid());

-- Staff read all (DPDP grievance / audit).
drop policy if exists consent_staff_select on public.consent_events;
create policy consent_staff_select on public.consent_events
  for select using (app_private.current_role() in ('admin','super_admin'));

-- A user may log their own consent decisions (e.g. toggling preferences later).
-- Signup rows are written by the service role, which bypasses RLS.
drop policy if exists consent_self_insert on public.consent_events;
create policy consent_self_insert on public.consent_events
  for insert with check (profile_id = auth.uid());
