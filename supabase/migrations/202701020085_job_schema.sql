-- Item 153: job schema depth. job_requests, screening_questions (job_orders
-- column) and featured (job_boosts) already exist. Add job_skills, hiring_team,
-- and job_versions (edit history via trigger). All staff-managed.

create table if not exists public.job_skills (
  job_order_id uuid not null references public.job_orders(id) on delete cascade,
  term_id uuid not null references public.taxonomy_terms(id) on delete cascade,
  weight int not null default 1 check (weight between 1 and 5),
  required boolean not null default false,
  primary key (job_order_id, term_id)
);

create table if not exists public.hiring_team (
  job_order_id uuid not null references public.job_orders(id) on delete cascade,
  member uuid not null references public.profiles(id) on delete cascade,
  team_role text not null default 'recruiter' check (team_role in ('owner','recruiter','coordinator','hiring_manager')),
  primary key (job_order_id, member)
);

create table if not exists public.job_versions (
  id bigint generated always as identity primary key,
  job_order_id uuid not null references public.job_orders(id) on delete cascade,
  snapshot jsonb not null,
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists job_versions_job_idx on public.job_versions (job_order_id, created_at desc);

-- Capture the previous state of a job on every update.
create or replace function public.log_job_version()
returns trigger language plpgsql security definer set search_path to '' as $fn$
begin
  insert into public.job_versions (job_order_id, snapshot, changed_by)
  values (old.id, jsonb_build_object(
    'title', old.title, 'description', old.description, 'location', old.location,
    'employment_type', old.employment_type, 'openings', old.openings,
    'min_rate', old.min_rate, 'max_rate', old.max_rate, 'priority', old.priority,
    'status', old.status
  ), auth.uid());
  return new;
end; $fn$;

drop trigger if exists job_orders_version on public.job_orders;
create trigger job_orders_version before update on public.job_orders
  for each row execute function public.log_job_version();

-- RLS: staff only.
do $$
declare t text;
begin
  foreach t in array array['job_skills','hiring_team','job_versions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %1$s_staff on public.%1$I for all to authenticated
      using (coalesce(app_private.current_role() in ('admin','super_admin'), false))
      with check (coalesce(app_private.current_role() in ('admin','super_admin'), false))$p$, t);
  end loop;
end $$;
