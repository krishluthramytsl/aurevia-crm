-- Hiring Events & Job Fairs: staff manage events; candidates see published ones and register.
-- events: staff-managed, candidate-visible only when published.
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  event_type text not null check (event_type in ('walk_in', 'campus', 'virtual', 'hiring_day', 'open_house')),
  starts_at timestamptz not null,
  venue text check (length(venue) <= 200),
  link text check (length(link) <= 500),
  roles text check (length(roles) <= 2000),
  openings int check (openings >= 0),
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.events enable row level security;

drop policy if exists events_select on public.events;
create policy events_select on public.events for select using (
  (published and (select app_private.current_role()) = 'user') or coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
);

-- event_registrations: candidate rows, scoped by auth.uid() in portal.
create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  candidate_id uuid not null references public.profiles(id),
  status text not null default 'registered' check (status in ('registered', 'arrived', 'no_show')),
  created_at timestamptz not null default now(),
  unique (event_id, candidate_id)
);

alter table public.event_registrations enable row level security;

drop policy if exists event_registrations_select on public.event_registrations;
create policy event_registrations_select on public.event_registrations for select using (
  coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
  or candidate_id = (select auth.uid())
);

create index if not exists events_starts_at_idx on public.events(starts_at);
create index if not exists event_registrations_candidate_idx on public.event_registrations(candidate_id);

-- Staff create an event (unpublished by default).
create or replace function public.create_event(
  p_title text, p_type text, p_starts timestamptz, p_venue text, p_link text, p_roles text, p_openings int
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_starts <= now() then raise exception 'Choose a future start time'; end if;
  if nullif(p_link, '') is not null and p_link !~* '^https?://[^[:space:]]+$' then
    raise exception 'Invalid event link';
  end if;
  insert into public.events (title, event_type, starts_at, venue, link, roles, openings, created_by)
    values (btrim(p_title), p_type, p_starts, nullif(p_venue, ''), nullif(p_link, ''), nullif(p_roles, ''), p_openings, auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'event.created', v_id);
  return v_id;
end;
$function$;
revoke all on function public.create_event(text, text, timestamptz, text, text, text, int) from public, anon;
grant execute on function public.create_event(text, text, timestamptz, text, text, text, int) to authenticated;

-- Staff publish or unpublish an event.
create or replace function public.publish_event(p_id uuid, p_published boolean)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role();
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  update public.events set published = p_published where id = p_id and (not p_published or starts_at > now());
  if not found then raise exception 'Event not found'; end if;
  insert into public.audit_events (actor, action, record_id)
    values (auth.uid(), case when p_published then 'event.published' else 'event.unpublished' end, p_id);
end;
$function$;
revoke all on function public.publish_event(uuid, boolean) from public, anon;
grant execute on function public.publish_event(uuid, boolean) to authenticated;

-- Candidate registers themselves for a published event.
create or replace function public.register_event(p_event uuid)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if app_private.current_role() is distinct from 'user' then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  perform 1 from public.events where id = p_event and published and starts_at > now() for share;
  if not found then
    raise exception 'Event unavailable';
  end if;
  insert into public.event_registrations (event_id, candidate_id)
    values (p_event, v_uid)
    on conflict (event_id, candidate_id) do nothing
    returning id into v_id;
  if v_id is null then
    select id into v_id from public.event_registrations where event_id = p_event and candidate_id = v_uid;
  else
    insert into public.audit_events (actor, action, record_id) values (v_uid, 'event.registered', v_id);
  end if;
  return v_id;
end;
$function$;
revoke all on function public.register_event(uuid) from public, anon;
grant execute on function public.register_event(uuid) to authenticated;

-- Staff mark a registration as arrived / no_show / registered.
create or replace function public.set_registration_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role();
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('registered', 'arrived', 'no_show') then raise exception 'Invalid status'; end if;
  update public.event_registrations set status = p_status where id = p_id;
  if not found then raise exception 'Registration not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'event.registration.' || p_status, p_id);
end;
$function$;
revoke all on function public.set_registration_status(uuid, text) from public, anon;
grant execute on function public.set_registration_status(uuid, text) to authenticated;

-- Only the role-checked, audited procedures may write these records.
revoke all on public.events, public.event_registrations from public, anon, authenticated;
grant select on public.events, public.event_registrations to authenticated;
