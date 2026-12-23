-- Trust & safety: moderation state on job orders (approve / flag / remove).
alter table public.job_orders
  add column if not exists moderation text not null default 'ok' check (moderation in ('ok','flagged','removed')),
  add column if not exists moderation_note text check (length(moderation_note) <= 1000);

create or replace function public.set_job_moderation(p_id uuid, p_state text, p_note text default null)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_state not in ('ok','flagged','removed') then raise exception 'Invalid state'; end if;
  update public.job_orders set moderation = p_state, moderation_note = nullif(p_note, '') where id = p_id;
  if not found then raise exception 'Job not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'job.moderation.' || p_state, p_id);
end;
$function$;
grant execute on function public.set_job_moderation(uuid, text, text) to authenticated;
