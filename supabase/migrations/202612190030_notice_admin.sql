-- Pin/unpin and delete notices (table has only select + insert policies).
create or replace function public.set_notice_pinned(p_id uuid, p_pinned boolean)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  update public.notices set pinned = coalesce(p_pinned, false) where id = p_id;
end;
$function$;
grant execute on function public.set_notice_pinned(uuid, boolean) to authenticated;

create or replace function public.delete_notice(p_id uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  delete from public.notices where id = p_id;
end;
$function$;
grant execute on function public.delete_notice(uuid) to authenticated;
