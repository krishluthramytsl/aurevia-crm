-- Post-hire check-in outcomes: staff log a review at each 30/90/180-day milestone.
create table if not exists public.check_ins (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements(id) on delete cascade,
  milestone int not null,
  sentiment text not null check (sentiment in ('good','ok','at_risk')),
  note text check (note is null or length(note) <= 4000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists check_ins_placement_idx on public.check_ins(placement_id);

alter table public.check_ins enable row level security;

drop policy if exists check_ins_staff_select on public.check_ins;
create policy check_ins_staff_select on public.check_ins
  for select using (app_private.current_role() in ('admin','super_admin'));

drop policy if exists check_ins_staff_insert on public.check_ins;
create policy check_ins_staff_insert on public.check_ins
  for insert with check (app_private.current_role() in ('admin','super_admin'));
