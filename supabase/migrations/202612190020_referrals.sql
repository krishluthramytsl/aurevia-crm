-- Candidate referrals: a candidate refers a friend; staff track outcome.
create table if not exists public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer uuid not null references public.profiles(id),
  friend_name text not null check (length(friend_name) between 1 and 160),
  friend_email text check (length(friend_email) <= 254),
  friend_phone text check (length(friend_phone) <= 40),
  role_interest text check (length(role_interest) <= 160),
  note text check (length(note) <= 2000),
  status text not null default 'new' check (status in ('new','invited','joined','rejected')),
  reward_note text check (length(reward_note) <= 400),
  created_at timestamptz not null default now()
);

alter table public.referrals enable row level security;

drop policy if exists referrals_select on public.referrals;
create policy referrals_select on public.referrals for select using (
  coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
  or referrer = (select auth.uid())
);

-- Candidate refers a friend.
create or replace function public.refer_friend(
  p_name text, p_email text, p_phone text, p_role text, p_note text
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_uid uuid := auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Access denied' using errcode = '42501'; end if;
  insert into public.referrals (referrer, friend_name, friend_email, friend_phone, role_interest, note)
    values (v_uid, p_name, nullif(p_email, ''), nullif(p_phone, ''), nullif(p_role, ''), nullif(p_note, ''))
    returning id into v_id;
  insert into public.notifications (profile_id, title, body, link)
    select id, 'New referral', p_name, '/crm/referrals'
    from public.profiles where role in ('admin','super_admin') and active;
  insert into public.audit_events (actor, action, record_id) values (v_uid, 'referral.created', v_id);
  return v_id;
end;
$function$;
grant execute on function public.refer_friend(text, text, text, text, text) to authenticated;

-- Staff update a referral's outcome.
create or replace function public.set_referral_status(p_id uuid, p_status text, p_reward text)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('new','invited','joined','rejected') then raise exception 'Invalid status'; end if;
  update public.referrals set status = p_status, reward_note = nullif(p_reward, '') where id = p_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'referral.' || p_status, p_id);
end;
$function$;
grant execute on function public.set_referral_status(uuid, text, text) to authenticated;
