-- Offers: staff send an offer to a candidate; candidate accepts/declines in portal.
-- candidate_id -> profiles(id) so portal RLS scopes by auth.uid().
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id),
  title text not null check (length(title) between 1 and 200),
  compensation text check (length(compensation) <= 120),
  location text check (length(location) <= 160),
  start_date date,
  details text check (length(details) <= 4000),
  status text not null default 'sent' check (status in ('sent', 'accepted', 'declined', 'expired')),
  expires_at date,
  decline_reason text check (length(decline_reason) <= 1000),
  created_by uuid references public.profiles(id),
  responded_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.offers enable row level security;

drop policy if exists offers_select on public.offers;
create policy offers_select on public.offers for select using (
  coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
  or candidate_id = (select auth.uid())
);

-- Staff send an offer and notify the candidate.
create or replace function public.send_offer(
  p_candidate uuid, p_title text, p_compensation text, p_location text, p_start date, p_details text, p_expires date
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.offers (candidate_id, title, compensation, location, start_date, details, expires_at, created_by)
    values (p_candidate, p_title, nullif(p_compensation, ''), nullif(p_location, ''), p_start, nullif(p_details, ''), p_expires, auth.uid())
    returning id into v_id;
  insert into public.notifications (profile_id, title, body, link)
    values (p_candidate, 'You received an offer', p_title, '/portal/offers');
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'offer.sent', v_id);
  return v_id;
end;
$function$;
grant execute on function public.send_offer(uuid, text, text, text, date, text, date) to authenticated;

-- Candidate accepts or declines their own offer; notifies super admins.
create or replace function public.respond_offer(p_id uuid, p_decision text, p_reason text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_title text;
begin
  if app_private.current_role() is distinct from 'user' then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_decision not in ('accepted', 'declined') then raise exception 'Invalid decision'; end if;
  update public.offers
    set status = p_decision,
        decline_reason = case when p_decision = 'declined' then nullif(p_reason, '') else null end,
        responded_at = now()
    where id = p_id and candidate_id = v_uid and status = 'sent'
    returning title into v_title;
  if not found then raise exception 'Offer unavailable'; end if;
  insert into public.notifications (profile_id, title, body, link)
    select id, 'Offer ' || p_decision, v_title, '/crm/offers'
    from public.profiles where role = 'super_admin' and active;
  insert into public.audit_events (actor, action, record_id) values (v_uid, 'offer.' || p_decision, p_id);
end;
$function$;
grant execute on function public.respond_offer(uuid, text, text) to authenticated;
