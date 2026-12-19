-- Interview scorecards: reviewers rate a candidate after an interview.
create table if not exists public.interview_scorecards (
  id uuid primary key default gen_random_uuid(),
  interview_id uuid not null references public.interviews(id) on delete cascade,
  reviewer uuid references public.profiles(id),
  rating int not null check (rating between 1 and 5),
  recommendation text not null check (recommendation in ('strong_yes','yes','maybe','no','strong_no')),
  strengths text check (length(strengths) <= 2000),
  concerns text check (length(concerns) <= 2000),
  created_at timestamptz not null default now(),
  unique (interview_id, reviewer)
);

alter table public.interview_scorecards enable row level security;

-- Staff-only: candidates do not see scorecards.
drop policy if exists scorecards_select on public.interview_scorecards;
create policy scorecards_select on public.interview_scorecards for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
);

create or replace function public.submit_scorecard(
  p_interview uuid, p_rating int, p_recommendation text, p_strengths text, p_concerns text
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_recommendation not in ('strong_yes','yes','maybe','no','strong_no') then raise exception 'Invalid recommendation'; end if;
  insert into public.interview_scorecards (interview_id, reviewer, rating, recommendation, strengths, concerns)
    values (p_interview, auth.uid(), p_rating, p_recommendation, nullif(p_strengths, ''), nullif(p_concerns, ''))
    on conflict (interview_id, reviewer) do update
      set rating = excluded.rating, recommendation = excluded.recommendation,
          strengths = excluded.strengths, concerns = excluded.concerns
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'scorecard.submitted', v_id);
  return v_id;
end;
$function$;
grant execute on function public.submit_scorecard(uuid, int, text, text, text) to authenticated;
