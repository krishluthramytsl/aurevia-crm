-- Verification & Recommendations: candidates request verifications and collect
-- recommendations; staff review the queue and vouch for candidates.
-- candidate_id -> profiles(id) so portal RLS scopes by auth.uid().
create table if not exists public.verifications (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id),
  kind text not null check (kind in ('email', 'phone', 'identity', 'education', 'employment')),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  evidence text check (length(evidence) <= 2000),
  note text check (length(note) <= 2000),
  reviewed_by uuid references public.profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index if not exists verifications_one_pending
  on public.verifications(candidate_id, kind) where status = 'pending';

alter table public.verifications enable row level security;

drop policy if exists verifications_select on public.verifications;
create policy verifications_select on public.verifications for select using (
  coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
  or candidate_id = (select auth.uid())
);

-- recommendations: staff-authored vouches attached to a candidate.
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id),
  author_name text not null check (length(author_name) between 1 and 200),
  author_title text check (length(author_title) <= 200),
  body text not null check (length(body) between 1 and 4000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.recommendations enable row level security;

drop policy if exists recommendations_select on public.recommendations;
create policy recommendations_select on public.recommendations for select using (
  coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
  or candidate_id = (select auth.uid())
);

-- Candidate requests a verification of their own record.
create or replace function public.request_verification(p_kind text, p_evidence text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if app_private.current_role() is distinct from 'user' then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_kind not in ('email', 'phone', 'identity', 'education', 'employment') then
    raise exception 'Invalid kind';
  end if;
  insert into public.verifications (candidate_id, kind, evidence, status)
    values (v_uid, p_kind, nullif(p_evidence, ''), 'pending')
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (v_uid, 'verification.requested', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.request_verification(text, text) from public, anon;
grant execute on function public.request_verification(text, text) to authenticated;

-- Staff mark a verification verified / rejected and notify the candidate.
create or replace function public.set_verification(p_id uuid, p_status text, p_note text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_candidate uuid; v_kind text;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('verified', 'rejected') then raise exception 'Invalid status'; end if;
  if p_status = 'rejected' and nullif(trim(p_note), '') is null then
    raise exception 'Please give a reason for rejection';
  end if;
  update public.verifications
    set status = p_status, note = nullif(p_note, ''), reviewed_by = auth.uid(), reviewed_at = now()
    where id = p_id and status = 'pending'
    returning candidate_id, kind into v_candidate, v_kind;
  if not found then raise exception 'Verification not found'; end if;
  insert into public.notifications (profile_id, title, body, link)
    values (v_candidate, 'Verification ' || p_status, v_kind, '/portal/verify');
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'verification.' || p_status, p_id);
end;
$function$;
revoke execute on function public.set_verification(uuid, text, text) from public, anon;
grant execute on function public.set_verification(uuid, text, text) to authenticated;

-- Staff add a recommendation for a candidate.
create or replace function public.add_recommendation(
  p_candidate uuid, p_author_name text, p_author_title text, p_body text
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if not exists (select 1 from public.profiles where id = p_candidate and role = 'user') then
    raise exception 'Candidate unavailable';
  end if;
  insert into public.recommendations (candidate_id, author_name, author_title, body, created_by)
    values (p_candidate, trim(p_author_name), nullif(trim(p_author_title), ''), trim(p_body), auth.uid())
    returning id into v_id;
  insert into public.notifications (profile_id, title, body, link)
    values (p_candidate, 'New recommendation added', p_author_name, '/portal/verify');
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'recommendation.added', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.add_recommendation(uuid, text, text, text) from public, anon;
grant execute on function public.add_recommendation(uuid, text, text, text) to authenticated;

revoke all on public.verifications, public.recommendations from public, anon, authenticated;
grant select on public.verifications, public.recommendations to authenticated;
