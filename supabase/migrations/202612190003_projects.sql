-- Recruiter Projects & Pipelines: a project is a hiring workspace that collects
-- candidates and moves each through recruiting stages on a kanban board.
-- NOTE: candidate_id references profiles(id) (not candidates(id)): the add-candidate
-- picker is fed by staff_list_candidates(), which returns profile ids of role 'user'
-- accounts — the same source offers uses. A candidates(id) FK would reject every insert.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  project_type text not null default 'job' check (project_type in ('job', 'client', 'talent_pool', 'campus')),
  status text not null default 'active' check (status in ('active', 'paused', 'closed')),
  target_hires int check (target_hires between 0 and 100000),
  owner uuid references public.profiles(id),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.projects enable row level security;

drop policy if exists projects_staff_select on public.projects;
create policy projects_staff_select on public.projects for select
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));
drop policy if exists projects_staff_insert on public.projects;
drop policy if exists projects_staff_update on public.projects;

create table if not exists public.project_candidates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  candidate_id uuid not null references public.profiles(id),
  stage text not null default 'sourced' check (stage in ('sourced', 'contacted', 'interested', 'screening', 'submitted', 'offer', 'joined')),
  rating int check (rating between 0 and 5),
  notes text check (length(notes) <= 4000),
  next_action_date date,
  added_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (project_id, candidate_id)
);

alter table public.project_candidates enable row level security;

drop policy if exists project_candidates_staff_select on public.project_candidates;
create policy project_candidates_staff_select on public.project_candidates for select
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));
drop policy if exists project_candidates_staff_insert on public.project_candidates;
drop policy if exists project_candidates_staff_update on public.project_candidates;

-- Staff create a hiring project and become its owner.
create or replace function public.create_project(p_name text, p_type text, p_target int)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if coalesce(p_type, '') not in ('job', 'client', 'talent_pool', 'campus') then
    raise exception 'Invalid project type';
  end if;
  insert into public.projects (name, project_type, target_hires, owner, created_by)
    values (btrim(p_name), p_type, p_target, auth.uid(), auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'project.created', v_id);
  return v_id;
end;
$function$;
revoke all on function public.create_project(text, text, int) from public, anon;
grant execute on function public.create_project(text, text, int) to authenticated;

-- Staff add a candidate to a project pipeline at the first stage.
create or replace function public.add_project_candidate(p_project uuid, p_candidate uuid)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  perform 1 from public.projects where id = p_project and status = 'active' for share;
  if not found then raise exception 'Project is not active'; end if;
  if not exists (select 1 from public.profiles where id = p_candidate and role = 'user' and active) then
    raise exception 'Active candidate account required';
  end if;
  insert into public.project_candidates (project_id, candidate_id, added_by)
    values (p_project, p_candidate, auth.uid())
    on conflict (project_id, candidate_id) do nothing
    returning id into v_id;
  if v_id is null then
    raise exception 'Candidate already in project' using errcode = '23505';
  end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'project.candidate_added', v_id);
  return v_id;
end;
$function$;
revoke all on function public.add_project_candidate(uuid, uuid) from public, anon;
grant execute on function public.add_project_candidate(uuid, uuid) to authenticated;

-- Staff move a project candidate to another pipeline stage.
create or replace function public.move_project_candidate(p_id uuid, p_stage text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role();
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_stage not in ('sourced', 'contacted', 'interested', 'screening', 'submitted', 'offer', 'joined') then
    raise exception 'Invalid stage';
  end if;
  perform 1 from public.projects p join public.project_candidates c on c.project_id = p.id
    where c.id = p_id and p.status = 'active' for share of p;
  if not found then raise exception 'Project is not active'; end if;
  update public.project_candidates set stage = p_stage where id = p_id;
  if not found then raise exception 'Project candidate not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'project.candidate_moved', p_id);
end;
$function$;
revoke all on function public.move_project_candidate(uuid, text) from public, anon;
grant execute on function public.move_project_candidate(uuid, text) to authenticated;

-- Only the role-checked, audited procedures may write these records.
revoke all on public.projects, public.project_candidates from public, anon, authenticated;
grant select on public.projects, public.project_candidates to authenticated;

create or replace function public.set_project_status(p_id uuid, p_status text)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
  if (app_private.current_role() in ('admin', 'super_admin')) is not true then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if coalesce(p_status, '') not in ('active', 'paused', 'closed') then raise exception 'Invalid project status'; end if;
  update public.projects set status = p_status where id = p_id;
  if not found then raise exception 'Project not found'; end if;
  insert into public.audit_events(actor, action, record_id) values (auth.uid(), 'project.' || p_status, p_id);
end;
$function$;
revoke all on function public.set_project_status(uuid, text) from public, anon;
grant execute on function public.set_project_status(uuid, text) to authenticated;
