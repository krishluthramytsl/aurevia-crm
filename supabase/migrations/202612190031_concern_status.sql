-- Staff resolve concerns (table has only select + insert policies).
create or replace function public.set_concern_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare v_profile uuid; v_subject text;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('open','in_progress','resolved') then raise exception 'Invalid status'; end if;
  update public.concerns set status = p_status where id = p_id
    returning profile_id, subject into v_profile, v_subject;
  if v_profile is not null then
    insert into public.notifications (profile_id, title, body, link)
      values (v_profile, 'Concern updated', coalesce(v_subject, 'Your concern') || ' is now ' || p_status, '/portal/concerns');
  end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'concern.' || p_status, p_id);
end;
$function$;
grant execute on function public.set_concern_status(uuid, text) to authenticated;
