-- Flow pack: advisor assignment, signup notifications, lead->client conversion,
-- and a private storage bucket for candidate document uploads.

-- #3 Advisor assignment: a staff member claims an enrollment.
create or replace function public.claim_enrollment(p_id uuid)
returns void
language plpgsql
security definer
set search_path to ''
as $function$
declare r public.account_role := app_private.current_role();
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  update public.enrollments set assigned_to = auth.uid() where id = p_id;
  if not found then raise exception 'Enrollment unavailable'; end if;
  insert into public.audit_events (actor, action, record_id)
    values (auth.uid(), 'enrollment.claimed', p_id);
end;
$function$;
grant execute on function public.claim_enrollment(uuid) to authenticated;

-- #4 Notify super admins on self-enroll (extends self_enroll from prior migration).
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
  v_label text;
begin
  if v_uid is null or r is distinct from 'user' then
    raise exception 'Access denied' using errcode = '42501';
  end if;

  select title into v_title
    from public.services where slug = p_service and published;
  if v_title is null then
    raise exception 'Service unavailable';
  end if;

  if exists (
    select 1 from public.enrollments
    where candidate_id = v_uid and title = v_title
      and status in ('onboarding', 'active')
  ) then
    raise exception 'Already enrolled' using errcode = '23505';
  end if;

  select full_name into v_name from public.profiles where id = v_uid;
  select email into v_email from auth.users where id = v_uid;
  v_label := coalesce(nullif(v_name, ''), v_email, 'A candidate');

  insert into public.candidates (id, name, email, status, created_by)
    values (v_uid, v_label, v_email, 'active', v_uid)
    on conflict (id) do nothing;

  insert into public.enrollments (candidate_id, title, status)
    values (v_uid, v_title, 'onboarding');

  insert into public.notifications (profile_id, title, body, link)
    select id, 'New enrollment', v_label || ' enrolled in ' || v_title, '/crm/enrollments'
    from public.profiles where role = 'super_admin' and active;

  insert into public.audit_events (actor, action, record_id)
    values (v_uid, 'enrollment.self', v_uid);
end;
$function$;
grant execute on function public.self_enroll(text) to authenticated;

-- #5 Lead -> client conversion.
create or replace function public.convert_lead(p_lead_id uuid)
returns uuid
language plpgsql
security definer
set search_path to ''
as $function$
declare
  r public.account_role := app_private.current_role();
  v_name text;
  v_cid uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  select name into v_name from public.leads where id = p_lead_id;
  if v_name is null then raise exception 'Lead unavailable'; end if;

  insert into public.clients (name, status, owner, created_by)
    values (v_name, 'prospect', auth.uid(), auth.uid())
    returning id into v_cid;

  update public.leads set status = 'closed' where id = p_lead_id;

  insert into public.audit_events (actor, action, record_id)
    values (auth.uid(), 'lead.converted', p_lead_id);
  return v_cid;
end;
$function$;
grant execute on function public.convert_lead(uuid) to authenticated;

-- #6 Private storage bucket for candidate documents (path = <auth.uid()>/<file>).
insert into storage.buckets (id, name, public)
  values ('documents', 'documents', false)
  on conflict (id) do nothing;

drop policy if exists "docs own all" on storage.objects;
create policy "docs own all" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "docs staff read" on storage.objects;
create policy "docs staff read" on storage.objects for select to authenticated
  using (bucket_id = 'documents'
         and coalesce(app_private.current_role() in ('admin', 'super_admin'), false));
