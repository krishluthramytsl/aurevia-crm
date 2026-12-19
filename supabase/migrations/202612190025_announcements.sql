-- Announcements: staff broadcast a message that fans out as notifications.
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  body text not null check (length(body) between 1 and 4000),
  audience text not null default 'candidates' check (audience in ('candidates','staff','all')),
  link text check (length(link) <= 400),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

drop policy if exists announcements_select on public.announcements;
create policy announcements_select on public.announcements for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
);

-- Staff broadcast: records the announcement and fans out a notification per matching active user.
create or replace function public.broadcast_announcement(p_title text, p_body text, p_audience text, p_link text)
returns integer
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid; v_count integer; v_link text := nullif(p_link, '');
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_audience not in ('candidates','staff','all') then raise exception 'Invalid audience'; end if;
  insert into public.announcements (title, body, audience, link, created_by)
    values (p_title, p_body, p_audience, v_link, auth.uid()) returning id into v_id;

  insert into public.notifications (profile_id, title, body, link)
  select p.id, p_title, p_body, v_link
  from public.profiles p
  where p.active
    and (
      p_audience = 'all'
      or (p_audience = 'candidates' and p.role = 'user')
      or (p_audience = 'staff' and p.role in ('admin','super_admin'))
    );
  get diagnostics v_count = row_count;

  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'announcement.sent', v_id);
  return v_count;
end;
$function$;
grant execute on function public.broadcast_announcement(text, text, text, text) to authenticated;
