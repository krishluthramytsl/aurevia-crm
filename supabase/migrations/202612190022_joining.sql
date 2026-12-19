-- Offer-to-join tracking: staff track a candidate from accepted offer to joined.
create table if not exists public.joinings (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid references public.offers(id) on delete set null,
  candidate_id uuid not null references public.profiles(id),
  title text,
  join_date date,
  status text not null default 'pending' check (status in ('pending','confirmed','joined','no_show','backed_out')),
  checklist jsonb not null default '[]',
  note text check (length(note) <= 2000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.joinings enable row level security;

drop policy if exists joinings_select on public.joinings;
create policy joinings_select on public.joinings for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
  or candidate_id = (select auth.uid())
);

-- Staff open a joining record (usually from an accepted offer).
create or replace function public.create_joining(p_offer uuid, p_candidate uuid, p_title text, p_date date)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.joinings (offer_id, candidate_id, title, join_date, created_by)
    values (p_offer, p_candidate, nullif(p_title, ''), p_date, auth.uid())
    returning id into v_id;
  insert into public.notifications (profile_id, title, body, link)
    values (p_candidate, 'Joining details', coalesce(nullif(p_title, ''), 'Your joining is being set up'), '/portal/offers');
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'joining.created', v_id);
  return v_id;
end;
$function$;
grant execute on function public.create_joining(uuid, uuid, text, date) to authenticated;

-- Staff update joining status / date.
create or replace function public.set_joining(p_id uuid, p_status text, p_date date)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare v_candidate uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('pending','confirmed','joined','no_show','backed_out') then raise exception 'Invalid status'; end if;
  update public.joinings set status = p_status, join_date = coalesce(p_date, join_date), updated_at = now()
    where id = p_id returning candidate_id into v_candidate;
  if not found then raise exception 'Not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'joining.' || p_status, p_id);
end;
$function$;
grant execute on function public.set_joining(uuid, text, date) to authenticated;
