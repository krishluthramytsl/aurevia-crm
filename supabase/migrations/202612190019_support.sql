-- Support tickets: candidates (and staff) raise tickets; staff work them in an inbox.
-- requester -> profiles(id). Internal messages are staff-only.
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.profiles(id),
  subject text not null check (length(subject) between 1 and 200),
  category text not null default 'general' check (category in ('general','login','payment','application','data','bug','other')),
  status text not null default 'open' check (status in ('open','pending','resolved','closed')),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  assigned_to uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  author uuid references public.profiles(id),
  body text not null check (length(body) between 1 and 4000),
  internal boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;

drop policy if exists support_tickets_select on public.support_tickets;
create policy support_tickets_select on public.support_tickets for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
  or requester = (select auth.uid())
);

drop policy if exists ticket_messages_select on public.ticket_messages;
create policy ticket_messages_select on public.ticket_messages for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
  or (
    not internal
    and exists (select 1 from public.support_tickets t where t.id = ticket_id and t.requester = (select auth.uid()))
  )
);

-- Open a ticket (candidate or staff). Returns the ticket id.
create or replace function public.open_ticket(p_subject text, p_category text, p_body text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Access denied' using errcode = '42501'; end if;
  insert into public.support_tickets (requester, subject, category)
    values (v_uid, p_subject, coalesce(nullif(p_category, ''), 'general'))
    returning id into v_id;
  insert into public.ticket_messages (ticket_id, author, body, internal)
    values (v_id, v_uid, p_body, false);
  insert into public.notifications (profile_id, title, body, link)
    select id, 'New support ticket', p_subject, '/crm/support'
    from public.profiles where role in ('admin','super_admin') and active;
  insert into public.audit_events (actor, action, record_id) values (v_uid, 'ticket.opened', v_id);
  return v_id;
end;
$function$;
grant execute on function public.open_ticket(text, text, text) to authenticated;

-- Reply to a ticket. Staff may post internal notes; requester may reply to their own ticket.
create or replace function public.reply_ticket(p_ticket uuid, p_body text, p_internal boolean)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid();
  v_staff boolean := coalesce(app_private.current_role() in ('admin','super_admin'), false);
  v_requester uuid;
begin
  select requester into v_requester from public.support_tickets where id = p_ticket;
  if v_requester is null then raise exception 'Ticket not found'; end if;
  if not v_staff and v_requester is distinct from v_uid then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.ticket_messages (ticket_id, author, body, internal)
    values (p_ticket, v_uid, p_body, v_staff and coalesce(p_internal, false));
  update public.support_tickets set updated_at = now(),
    status = case when v_staff then 'pending' else 'open' end
    where id = p_ticket;
  if v_staff then
    insert into public.notifications (profile_id, title, body, link)
      values (v_requester, 'Support replied', (select subject from public.support_tickets where id = p_ticket), '/portal/support');
  end if;
end;
$function$;
grant execute on function public.reply_ticket(uuid, text, boolean) to authenticated;

-- Staff set ticket status / assignment.
create or replace function public.set_ticket_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('open','pending','resolved','closed') then raise exception 'Invalid status'; end if;
  update public.support_tickets set status = p_status, updated_at = now(), assigned_to = coalesce(assigned_to, auth.uid())
    where id = p_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'ticket.' || p_status, p_id);
end;
$function$;
grant execute on function public.set_ticket_status(uuid, text) to authenticated;
