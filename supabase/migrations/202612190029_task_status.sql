-- Allow staff to advance a task's status (tasks table has no update policy).
create or replace function public.set_task_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('open','in_progress','done') then raise exception 'Invalid status'; end if;
  update public.tasks set status = p_status where id = p_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'task.' || p_status, p_id);
end;
$function$;
grant execute on function public.set_task_status(uuid, text) to authenticated;
