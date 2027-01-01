-- Client (employer) review of agency-submitted candidates: shortlist, rate,
-- request interview, leave feedback. Writes go through a definer RPC so the
-- employer can only touch the client_* fields on their own submissions.
alter table public.submissions
  add column if not exists client_decision text not null default 'pending'
    check (client_decision in ('pending','shortlisted','interview','declined')),
  add column if not exists client_rating int check (client_rating between 1 and 5),
  add column if not exists client_feedback text check (client_feedback is null or length(client_feedback) <= 2000);

-- Employer reads submissions for their own company's jobs.
drop policy if exists submissions_employer_select on public.submissions;
create policy submissions_employer_select on public.submissions for select to authenticated
  using (app_private.current_role() = 'employer'
    and job_order_id in (select id from public.job_orders where client_id = app_private.employer_client()));

-- Employer reads only the candidates submitted to their own company's jobs.
drop policy if exists candidates_employer_select on public.candidates;
create policy candidates_employer_select on public.candidates for select to authenticated
  using (app_private.current_role() = 'employer' and id in (
    select s.candidate_id from public.submissions s
    join public.job_orders jo on jo.id = s.job_order_id
    where jo.client_id = app_private.employer_client()));

create or replace function public.employer_review_submission(p_id uuid, p_decision text, p_rating int, p_feedback text)
returns void language plpgsql security definer set search_path='' as $$
declare cid uuid;
begin
  if app_private.current_role() <> 'employer' then raise exception 'Employer only'; end if;
  if p_decision not in ('pending','shortlisted','interview','declined') then raise exception 'Bad decision'; end if;
  select jo.client_id into cid
  from public.submissions s join public.job_orders jo on jo.id = s.job_order_id
  where s.id = p_id;
  if cid is null or cid <> app_private.employer_client() then raise exception 'Not your submission'; end if;
  update public.submissions set
    client_decision = p_decision,
    client_rating = case when p_rating between 1 and 5 then p_rating else null end,
    client_feedback = nullif(btrim(p_feedback), '')
  where id = p_id;
end $$;
revoke all on function public.employer_review_submission(uuid, text, int, text) from public, anon;
grant execute on function public.employer_review_submission(uuid, text, int, text) to authenticated;
