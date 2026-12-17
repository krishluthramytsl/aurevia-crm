-- Public candidate self-service: self_enroll.
-- A signed-in candidate (role='user') enrolls themselves in a published service.
-- enrollments.candidate_id references profiles(id), so the row keys on auth.uid()
-- and the existing scoped_enrollments RLS ("candidate_id = auth.uid()") shows it
-- to that candidate. Also upserts a CRM candidates record keyed by the same id so
-- staff see self-signups in /crm/candidates.
create or replace function public.self_enroll(p_service text)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare
  r public.account_role := app_private.current_role();
  v_uid uuid := auth.uid();
  v_title text;
  v_name text;
  v_email text;
begin
  if v_uid is null or r is distinct from 'user' then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  select title into v_title
    from public.services where slug = p_service and published;
  if v_title is null then
    raise exception 'Service unavailable';
  end if;

  -- one open enrollment per service
  if exists (
    select 1 from public.enrollments
    where candidate_id = v_uid and title = v_title
      and status in ('onboarding', 'active')
  ) then
    raise exception 'Already enrolled' using errcode = '23505';
  end if;

  select full_name into v_name from public.profiles where id = v_uid;
  select email into v_email from auth.users where id = v_uid;

  insert into public.candidates (id, name, email, status, created_by)
    values (v_uid, coalesce(nullif(v_name, ''), v_email, 'Candidate'),
            v_email, 'active', v_uid)
    on conflict (id) do nothing;

  insert into public.enrollments (candidate_id, title, status)
    values (v_uid, v_title, 'onboarding');

  insert into public.audit_events (actor, action, record_id)
    values (v_uid, 'enrollment.self', v_uid);
end;
$function$;

grant execute on function public.self_enroll(text) to authenticated;
