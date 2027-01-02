-- Item 57: offer negotiate / counter.

alter table public.offers drop constraint if exists offers_status_check;
alter table public.offers add constraint offers_status_check
  check (status = any (array['sent','accepted','declined','expired','countered']));

-- Back-and-forth counter thread on an offer.
create table if not exists public.offer_counters (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers(id) on delete cascade,
  party text not null check (party in ('candidate','staff')),
  compensation text check (compensation is null or length(compensation) <= 120),
  note text check (note is null or length(note) <= 2000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
create index if not exists offer_counters_offer_idx on public.offer_counters (offer_id, created_at);
alter table public.offer_counters enable row level security;
revoke all on public.offer_counters from anon, authenticated;
grant select on public.offer_counters to authenticated;

-- Ownership helper (authenticated has no direct SELECT on offers).
create or replace function app_private.owns_offer(p_offer uuid)
returns boolean language sql stable security definer set search_path to '' as $function$
  select exists (select 1 from public.offers o where o.id = p_offer and o.candidate_id = auth.uid());
$function$;
grant execute on function app_private.owns_offer(uuid) to authenticated;

drop policy if exists counters_select on public.offer_counters;
create policy counters_select on public.offer_counters for select to authenticated
  using (
    coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
    or app_private.owns_offer(offer_counters.offer_id)
  );

-- Candidate proposes a counter on their own live offer.
create or replace function public.counter_offer(p_offer uuid, p_comp text, p_note text)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_title text;
begin
  if app_private.current_role() is distinct from 'user' then
    raise exception 'Access denied' using errcode='42501'; end if;
  update public.offers set status = 'countered'
    where id = p_offer and candidate_id = auth.uid() and status in ('sent','countered')
    returning title into v_title;
  if not found then raise exception 'Offer unavailable'; end if;
  insert into public.offer_counters (offer_id, party, compensation, note, created_by)
    values (p_offer, 'candidate', nullif(btrim(p_comp), ''), nullif(btrim(p_note), ''), auth.uid());
  insert into public.notifications (profile_id, title, body, link)
    select id, 'Offer counter received', v_title, '/crm/offers'
    from public.profiles where role in ('admin','super_admin') and active;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'offer.countered', p_offer);
end; $function$;
revoke all on function public.counter_offer(uuid, text, text) from public, anon;
grant execute on function public.counter_offer(uuid, text, text) to authenticated;

-- Staff responds to a counter: 'revise' re-offers (optionally new comp) and
-- returns the offer to 'sent'; 'decline' closes it.
create or replace function public.respond_counter(p_offer uuid, p_action text, p_comp text, p_note text)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_cand uuid; v_title text;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501'; end if;
  if p_action not in ('revise','decline') then raise exception 'Invalid action'; end if;
  select candidate_id, title into v_cand, v_title from public.offers where id = p_offer and status = 'countered';
  if v_cand is null then raise exception 'No counter to respond to'; end if;
  insert into public.offer_counters (offer_id, party, compensation, note, created_by)
    values (p_offer, 'staff', nullif(btrim(p_comp), ''), nullif(btrim(p_note), ''), auth.uid());
  if p_action = 'revise' then
    update public.offers
      set compensation = coalesce(nullif(btrim(p_comp), ''), compensation),
          status = 'sent', responded_at = null
      where id = p_offer;
    insert into public.notifications (profile_id, title, body, link)
      values (v_cand, 'Offer revised', v_title, '/portal/offers');
  else
    update public.offers set status = 'declined', decline_reason = nullif(btrim(p_note), '') where id = p_offer;
    insert into public.notifications (profile_id, title, body, link)
      values (v_cand, 'Offer closed', v_title, '/portal/offers');
  end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'offer.counter_' || p_action, p_offer);
end; $function$;
revoke all on function public.respond_counter(uuid, text, text, text) from public, anon;
grant execute on function public.respond_counter(uuid, text, text, text) to authenticated;
