-- Remove demo rows (prefixed [DEMO]). Staff only; no delete RLS policy exists.
create or replace function public.purge_demo_data()
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  delete from public.job_orders where title like '[DEMO]%';
  delete from public.candidates where name like '[DEMO]%';
  delete from public.clients where name like '[DEMO]%';
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'demo.purged', auth.uid());
end;
$function$;
grant execute on function public.purge_demo_data() to authenticated;
