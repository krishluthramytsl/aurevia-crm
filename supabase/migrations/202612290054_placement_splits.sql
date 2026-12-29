-- Split placements: share a placement's fee across consultants / partner
-- agencies (e.g. 60% delivery, 40% BD).
create table if not exists public.placement_splits (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements(id) on delete cascade,
  partner text not null check (length(trim(partner)) between 1 and 120),
  role text check (role is null or length(role) <= 60),
  pct numeric(5,2) not null check (pct >= 0 and pct <= 100),
  created_at timestamptz not null default now()
);
create index if not exists placement_splits_pid on public.placement_splits(placement_id);

alter table public.placement_splits enable row level security;
revoke all on public.placement_splits from public, anon, authenticated;
grant select, insert, delete on public.placement_splits to authenticated;
create policy psplit_staff on public.placement_splits for all to authenticated
  using (app_private.current_role() in ('admin','super_admin'))
  with check (app_private.current_role() in ('admin','super_admin'));
