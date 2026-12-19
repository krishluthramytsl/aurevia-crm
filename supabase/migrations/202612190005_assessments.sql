-- Assessments & Skill Badges: staff author assessments; candidates take them,
-- and a passing attempt mints a self-reported skill badge on the candidate's profile.

-- Catalog of assessments. Candidates must read active ones to take them.
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  skill text not null check (length(skill) between 1 and 120),
  pass_score int not null default 60 check (pass_score between 0 and 100),
  questions jsonb not null default '[]' check (jsonb_typeof(questions) = 'array' and length(questions::text) <= 32000),
  active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.assessments enable row level security;

drop policy if exists assessments_select on public.assessments;
create policy assessments_select on public.assessments for select to authenticated using (
  active or coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
);

-- Candidate attempts. candidate_id -> profiles(id) so portal RLS scopes by auth.uid().
create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  score int not null check (score between 0 and 100),
  passed boolean not null,
  answers jsonb,
  submitted_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.assessment_attempts enable row level security;

drop policy if exists assessment_attempts_select on public.assessment_attempts;
create policy assessment_attempts_select on public.assessment_attempts for select to authenticated using (
  coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
  or candidate_id = (select auth.uid())
);

-- Self-reported skill badges earned by passing assessments. One badge per skill per candidate.
create table if not exists public.skill_badges (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id),
  skill text not null check (length(skill) between 1 and 120),
  level text not null default 'self_reported',
  source text,
  created_at timestamptz not null default now(),
  unique (candidate_id, skill)
);

alter table public.skill_badges enable row level security;

drop policy if exists skill_badges_select on public.skill_badges;
create policy skill_badges_select on public.skill_badges for select to authenticated using (
  coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
  or candidate_id = (select auth.uid())
);

-- Staff author an assessment.
create or replace function public.create_assessment(
  p_title text, p_skill text, p_pass int, p_questions jsonb
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.assessments (title, skill, pass_score, questions, created_by)
    values (trim(p_title), trim(p_skill), coalesce(p_pass, 60), coalesce(p_questions, '[]'::jsonb), auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'assessment.created', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.create_assessment(text, text, int, jsonb) from public, anon;
grant execute on function public.create_assessment(text, text, int, jsonb) to authenticated;

-- Candidate submits an attempt. Passing mints a self-reported skill badge for the skill.
create or replace function public.submit_assessment(
  p_assessment uuid, p_answers jsonb, p_score int
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_skill text;
  v_pass int;
  v_passed boolean;
  v_id uuid;
begin
  if app_private.current_role() is distinct from 'user' then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  select skill, pass_score into v_skill, v_pass
    from public.assessments where id = p_assessment and active;
  if not found then raise exception 'Assessment unavailable'; end if;
  if p_score is null or p_score not between 0 and 100 then raise exception 'Invalid score'; end if;
  v_passed := p_score >= v_pass;
  insert into public.assessment_attempts (candidate_id, assessment_id, score, passed, answers)
    values (v_uid, p_assessment, p_score, v_passed, jsonb_build_object('self_score', p_score))
    returning id into v_id;
  if v_passed then
    insert into public.skill_badges (candidate_id, skill, level, source)
      values (v_uid, v_skill, 'self_reported', 'self_assessment')
      on conflict (candidate_id, skill) do nothing;
  end if;
  insert into public.audit_events (actor, action, record_id) values (v_uid, 'assessment.submitted', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.submit_assessment(uuid, jsonb, int) from public, anon;
grant execute on function public.submit_assessment(uuid, jsonb, int) to authenticated;

revoke all on public.assessments, public.assessment_attempts, public.skill_badges from public, anon, authenticated;
grant select on public.assessments, public.assessment_attempts, public.skill_badges to authenticated;
