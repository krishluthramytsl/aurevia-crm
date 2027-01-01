-- Business-development pipeline for prospect clients.
alter table public.clients
  add column if not exists bd_stage text not null default 'lead'
    check (bd_stage in ('lead','contacted','pitched','negotiation','won','lost')),
  add column if not exists bd_next_action date;

create or replace function public.set_bd_stage(p_id uuid, p_stage text, p_next date)
returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_stage not in ('lead','contacted','pitched','negotiation','won','lost') then
    raise exception 'Invalid stage';
  end if;
  update public.clients
    set bd_stage = p_stage,
        bd_next_action = p_next,
        status = case when p_stage = 'won' then 'active' else status end
    where id = p_id;
  if not found then raise exception 'Client not found'; end if;
end $$;
revoke all on function public.set_bd_stage(uuid, text, date) from public, anon;
grant execute on function public.set_bd_stage(uuid, text, date) to authenticated;
