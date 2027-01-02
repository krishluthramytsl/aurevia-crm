-- Item 79: client (employer) portal — feedback history timeline + agency-shared docs.

-- 1. Feedback history: every employer review action is logged. The submissions
--    columns keep only the latest decision; this table keeps the full timeline.
create table if not exists public.submission_feedback (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  decision text not null check (decision in ('pending','shortlisted','interview','declined')),
  rating int check (rating between 1 and 5),
  feedback text check (feedback is null or length(feedback) <= 2000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.submission_feedback enable row level security;
drop policy if exists submission_feedback_staff on public.submission_feedback;
create policy submission_feedback_staff on public.submission_feedback for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));
drop policy if exists submission_feedback_employer on public.submission_feedback;
create policy submission_feedback_employer on public.submission_feedback for select to authenticated
  using (app_private.current_role() = 'employer' and client_id = app_private.employer_client());

-- 2. Shared docs: agency staff shares a document link with the client on a submission.
create table if not exists public.submission_shared_docs (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.submissions(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  label text not null check (length(btrim(label)) > 0 and length(label) <= 200),
  url text not null check (url ~* '^https?://[^[:space:]]+$'),
  shared_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.submission_shared_docs enable row level security;
drop policy if exists shared_docs_staff on public.submission_shared_docs;
create policy shared_docs_staff on public.submission_shared_docs for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));
drop policy if exists shared_docs_employer on public.submission_shared_docs;
create policy shared_docs_employer on public.submission_shared_docs for select to authenticated
  using (app_private.current_role() = 'employer' and client_id = app_private.employer_client());

-- Rewrite employer_review_submission to also append a history row.
create or replace function public.employer_review_submission(p_id uuid, p_decision text, p_rating int, p_feedback text)
returns void language plpgsql security definer set search_path='' as $$
declare cid uuid; v_rating int;
begin
  if app_private.current_role() <> 'employer' then raise exception 'Employer only'; end if;
  if p_decision not in ('pending','shortlisted','interview','declined') then raise exception 'Bad decision'; end if;
  select jo.client_id into cid
  from public.submissions s join public.job_orders jo on jo.id = s.job_order_id
  where s.id = p_id;
  if cid is null or cid <> app_private.employer_client() then raise exception 'Not your submission'; end if;
  v_rating := case when p_rating between 1 and 5 then p_rating else null end;
  update public.submissions set
    client_decision = p_decision,
    client_rating = v_rating,
    client_feedback = nullif(btrim(p_feedback), '')
  where id = p_id;
  insert into public.submission_feedback (submission_id, client_id, decision, rating, feedback, created_by)
    values (p_id, cid, p_decision, v_rating, nullif(btrim(p_feedback), ''), auth.uid());
end $$;
revoke all on function public.employer_review_submission(uuid, text, int, text) from public, anon;
grant execute on function public.employer_review_submission(uuid, text, int, text) to authenticated;

-- Staff shares a document link with the client on a submission.
create or replace function public.share_submission_doc(p_submission uuid, p_label text, p_url text)
returns uuid language plpgsql security definer set search_path='' as $$
declare cid uuid; v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  select jo.client_id into cid
  from public.submissions s join public.job_orders jo on jo.id = s.job_order_id
  where s.id = p_submission;
  if cid is null then raise exception 'Submission not found'; end if;
  insert into public.submission_shared_docs (submission_id, client_id, label, url, shared_by)
    values (p_submission, cid, btrim(p_label), btrim(p_url), auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'submission_doc.shared', v_id);
  return v_id;
end $$;
revoke all on function public.share_submission_doc(uuid, text, text) from public, anon;
grant execute on function public.share_submission_doc(uuid, text, text) to authenticated;

revoke all on public.submission_feedback, public.submission_shared_docs from public, anon, authenticated;
grant select on public.submission_feedback, public.submission_shared_docs to authenticated;
