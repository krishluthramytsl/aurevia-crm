-- Item 68: interview kit, debrief, and candidate self-schedule slots.

alter table public.interviews
  add column if not exists kit text check (kit is null or length(kit) <= 4000),
  add column if not exists debrief text check (debrief is null or length(debrief) <= 4000),
  add column if not exists outcome text check (outcome is null or outcome in ('proceed','hold','reject'));

-- Proposed time slots a candidate can pick from.
create table if not exists public.interview_slots (
  id uuid primary key default gen_random_uuid(),
  interview_id uuid not null references public.interviews(id) on delete cascade,
  slot_at timestamptz not null,
  chosen boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists interview_slots_interview_idx on public.interview_slots (interview_id);
alter table public.interview_slots enable row level security;
revoke all on public.interview_slots from anon, authenticated;
grant select on public.interview_slots to authenticated;

-- Ownership check via a definer helper: authenticated has no direct SELECT on
-- interviews, so an inline subquery in the policy would be denied.
create or replace function app_private.owns_interview(p_iv uuid)
returns boolean language sql stable security definer set search_path to '' as $function$
  select exists (select 1 from public.interviews i where i.id = p_iv and i.candidate_id = auth.uid());
$function$;
grant execute on function app_private.owns_interview(uuid) to authenticated;

-- Staff read all; a candidate reads slots for their own interview.
drop policy if exists slots_select on public.interview_slots;
create policy slots_select on public.interview_slots for select to authenticated
  using (
    coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
    or app_private.owns_interview(interview_slots.interview_id)
  );

-- Staff sets the interview kit (focus areas / questions).
create or replace function public.set_interview_kit(p_id uuid, p_kit text)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501'; end if;
  update public.interviews set kit = nullif(btrim(p_kit), '') where id = p_id;
  if not found then raise exception 'Interview not found'; end if;
end; $function$;
revoke all on function public.set_interview_kit(uuid, text) from public, anon;
grant execute on function public.set_interview_kit(uuid, text) to authenticated;

-- Staff records the debrief + recommendation after the interview.
create or replace function public.record_debrief(p_id uuid, p_debrief text, p_outcome text)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501'; end if;
  if p_outcome is not null and p_outcome <> '' and p_outcome not in ('proceed','hold','reject') then
    raise exception 'Invalid outcome'; end if;
  update public.interviews
    set debrief = nullif(btrim(p_debrief), ''), outcome = nullif(p_outcome, '')
    where id = p_id;
  if not found then raise exception 'Interview not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'interview.debriefed', p_id);
end; $function$;
revoke all on function public.record_debrief(uuid, text, text) from public, anon;
grant execute on function public.record_debrief(uuid, text, text) to authenticated;

-- Staff proposes a fresh set of slots (replaces any not yet chosen).
create or replace function public.propose_interview_slots(p_interview uuid, p_times timestamptz[])
returns void language plpgsql security definer set search_path to '' as $function$
declare t timestamptz;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501'; end if;
  if not exists (select 1 from public.interviews where id = p_interview) then
    raise exception 'Interview not found'; end if;
  delete from public.interview_slots where interview_id = p_interview and chosen = false;
  foreach t in array coalesce(p_times, '{}'::timestamptz[]) loop
    insert into public.interview_slots (interview_id, slot_at) values (p_interview, t);
  end loop;
end; $function$;
revoke all on function public.propose_interview_slots(uuid, timestamptz[]) from public, anon;
grant execute on function public.propose_interview_slots(uuid, timestamptz[]) to authenticated;

-- Candidate chooses one of the offered slots for their own interview.
create or replace function public.choose_interview_slot(p_slot uuid)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_interview uuid; v_when timestamptz; v_owner uuid;
begin
  select s.interview_id, s.slot_at, i.candidate_id
    into v_interview, v_when, v_owner
  from public.interview_slots s join public.interviews i on i.id = s.interview_id
  where s.id = p_slot;
  if v_interview is null then raise exception 'Slot not found'; end if;
  if v_owner is distinct from auth.uid() then raise exception 'Not your interview' using errcode='42501'; end if;
  update public.interview_slots set chosen = (id = p_slot) where interview_id = v_interview;
  update public.interviews set scheduled_at = v_when, status = 'scheduled' where id = v_interview;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'interview.slot_chosen', v_interview);
end; $function$;
revoke all on function public.choose_interview_slot(uuid) from public, anon;
grant execute on function public.choose_interview_slot(uuid) to authenticated;
