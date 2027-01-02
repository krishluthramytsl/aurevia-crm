-- Item 88: shareable referral links + per-job referral bonus.

-- Each profile gets a stable short referral code for shareable links.
alter table public.profiles
  add column if not exists referral_code text;
update public.profiles set referral_code = substr(md5(gen_random_uuid()::text), 1, 10)
  where referral_code is null;
alter table public.profiles
  alter column referral_code set default substr(md5(gen_random_uuid()::text), 1, 10);
create unique index if not exists profiles_referral_code_key on public.profiles(referral_code);

-- Per-job referral bonus (₹, advisory; payout itself is deferred with billing).
alter table public.job_orders
  add column if not exists referral_bonus integer
    check (referral_bonus is null or referral_bonus between 0 and 100000000);

-- A friend claims a referral via someone's shareable link. Anon-callable: it
-- resolves the referrer from the code and records a referral in the staff queue.
create or replace function public.claim_referral(
  p_code text, p_name text, p_email text, p_phone text, p_role text
) returns boolean
language plpgsql security definer set search_path to ''
as $function$
declare v_ref uuid; v_id uuid;
begin
  if length(coalesce(btrim(p_name), '')) = 0 then raise exception 'Name required'; end if;
  select id into v_ref from public.profiles where referral_code = p_code;
  if v_ref is null then return false; end if;  -- unknown link: accept nothing
  insert into public.referrals (referrer, friend_name, friend_email, friend_phone, role_interest, note)
    values (v_ref, btrim(p_name), nullif(btrim(p_email), ''), nullif(btrim(p_phone), ''), nullif(btrim(p_role), ''), 'Via referral link')
    returning id into v_id;
  insert into public.notifications (profile_id, title, body, link)
    select id, 'New referral (link)', btrim(p_name), '/crm/referrals'
    from public.profiles where role in ('admin','super_admin') and active;
  insert into public.audit_events (actor, action, record_id) values (v_ref, 'referral.link_claimed', v_id);
  return true;
end;
$function$;
revoke all on function public.claim_referral(text, text, text, text, text) from public;
grant execute on function public.claim_referral(text, text, text, text, text) to anon, authenticated;
