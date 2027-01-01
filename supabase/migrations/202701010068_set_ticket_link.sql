-- Staff set/clear the record a ticket concerns (support_tickets has only a
-- SELECT policy, so writes go through this definer RPC).
create or replace function public.set_ticket_link(p_id uuid, p_kind text, p_related uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_kind is not null and p_kind not in ('candidate','job','placement','client') then
    raise exception 'Invalid link kind';
  end if;
  update public.support_tickets
    set related_kind = p_kind, related_id = case when p_kind is null then null else p_related end
    where id = p_id;
  if not found then raise exception 'Ticket not found'; end if;
end $$;
revoke all on function public.set_ticket_link(uuid, text, uuid) from public, anon;
grant execute on function public.set_ticket_link(uuid, text, uuid) to authenticated;
