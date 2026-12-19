-- Interviews: staff schedule, candidate sees their own. candidate_id -> profiles(id)
-- to match the portal's auth.uid() scoping convention.
create table if not exists public.interviews (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id),
  title text not null check (length(title) between 1 and 200),
  mode text not null default 'video' check (mode in ('phone', 'video', 'onsite', 'panel')),
  scheduled_at timestamptz not null,
  location text check (length(location) <= 400),
  status text not null default 'scheduled' check (status in ('scheduled', 'completed', 'cancelled', 'no_show')),
  notes text check (length(notes) <= 2000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.interviews enable row level security;

drop policy if exists interviews_select on public.interviews;
create policy interviews_select on public.interviews for select using (
  coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false)
  or candidate_id = (select auth.uid())
);

-- Staff schedule an interview for a candidate and notify them.
create or replace function public.schedule_interview(
  p_candidate uuid, p_title text, p_mode text, p_when timestamptz, p_location text
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_mode not in ('phone', 'video', 'onsite', 'panel') then raise exception 'Invalid mode'; end if;
  insert into public.interviews (candidate_id, title, mode, scheduled_at, location, created_by)
    values (p_candidate, p_title, p_mode, p_when, nullif(p_location, ''), auth.uid())
    returning id into v_id;
  insert into public.notifications (profile_id, title, body, link)
    values (p_candidate, 'Interview scheduled',
            p_title || ' — ' || to_char(p_when, 'DD Mon YYYY HH24:MI'), '/portal/interviews');
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'interview.scheduled', v_id);
  return v_id;
end;
$function$;
grant execute on function public.schedule_interview(uuid, text, text, timestamptz, text) to authenticated;

create or replace function public.set_interview_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_cand uuid; v_title text;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('scheduled', 'completed', 'cancelled', 'no_show') then raise exception 'Invalid status'; end if;
  update public.interviews set status = p_status where id = p_id
    returning candidate_id, title into v_cand, v_title;
  if not found then raise exception 'Interview unavailable'; end if;
  insert into public.notifications (profile_id, title, body, link)
    values (v_cand, 'Interview updated', v_title || ' is now ' || p_status, '/portal/interviews');
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'interview.' || p_status, p_id);
end;
$function$;
grant execute on function public.set_interview_status(uuid, text) to authenticated;
