-- Onboarding checklist per joining (offer -> joining -> onboarding tasks).
create table if not exists public.onboarding_tasks (
  id uuid primary key default gen_random_uuid(),
  joining_id uuid not null references public.joinings(id) on delete cascade,
  label text not null check (length(label) between 1 and 200),
  done boolean not null default false,
  done_at timestamptz,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists onboarding_tasks_joining_idx on public.onboarding_tasks (joining_id);

alter table public.onboarding_tasks enable row level security;
revoke all on public.onboarding_tasks from anon, authenticated;
grant select, update on public.onboarding_tasks to authenticated;

drop policy if exists onboarding_select on public.onboarding_tasks;
create policy onboarding_select on public.onboarding_tasks for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));

drop policy if exists onboarding_update on public.onboarding_tasks;
create policy onboarding_update on public.onboarding_tasks for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));

-- Seed India-standard onboarding steps for a joining (idempotent).
create or replace function public.seed_onboarding(p_joining uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare v_labels text[] := array[
  'Offer letter signed',
  'Aadhaar + PAN collected (masked)',
  'Background verification initiated',
  'Bank + EPF/ESI/UAN details collected',
  'Equipment and workspace assigned',
  'Email and system access granted',
  'Day-1 induction scheduled'
]; i int;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if exists (select 1 from public.onboarding_tasks where joining_id = p_joining) then return; end if;
  for i in 1 .. array_length(v_labels, 1) loop
    insert into public.onboarding_tasks (joining_id, label, sort) values (p_joining, v_labels[i], i);
  end loop;
end;
$function$;
grant execute on function public.seed_onboarding(uuid) to authenticated;
