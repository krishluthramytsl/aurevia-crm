-- Item 108: structured analytics event log + catalogue.
-- Distinct from `audit_events` (coarse actor/action/record) and `events`
-- (career fairs). This is the product-analytics stream behind items 110-112.
create table if not exists public.app_events (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor uuid references public.profiles(id) on delete set null,
  category text not null check (category in (
    'acquisition','search','apply','employer','pipeline',
    'interview','offer','messaging','retention','revenue')),
  event text not null check (length(event) between 1 and 80),
  subject_id uuid,
  props jsonb not null default '{}'::jsonb
);
create index if not exists app_events_cat_time_idx on public.app_events (category, occurred_at desc);
create index if not exists app_events_event_time_idx on public.app_events (event, occurred_at desc);
create index if not exists app_events_actor_idx on public.app_events (actor, occurred_at desc);

alter table public.app_events enable row level security;
revoke all on public.app_events from anon, authenticated;
grant select on public.app_events to authenticated;
-- Only staff read the raw stream; writes go through log_event.
drop policy if exists app_events_staff_select on public.app_events;
create policy app_events_staff_select on public.app_events for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));

-- Append one analytics event. Anon-callable (acquisition/search from public
-- pages); actor is taken from the session, never the caller's claim.
create or replace function public.log_event(p_category text, p_event text, p_subject uuid, p_props jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if p_category not in ('acquisition','search','apply','employer','pipeline',
    'interview','offer','messaging','retention','revenue') then
    raise exception 'Unknown event category %', p_category;
  end if;
  insert into public.app_events (actor, category, event, subject_id, props)
    values (auth.uid(), p_category, left(btrim(p_event), 80), p_subject, coalesce(p_props, '{}'::jsonb));
exception when others then
  -- Telemetry must never break the user action that triggered it.
  return;
end; $function$;
revoke all on function public.log_event(text, text, uuid, jsonb) from public;
grant execute on function public.log_event(text, text, uuid, jsonb) to anon, authenticated;
