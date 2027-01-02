-- Item 162: daily_*_stats + market_stats, computed live (nightly
-- materialization into rollup tables is deferred with the cron runner).
-- Raw events already exist as app_events (item 108).

-- Per-day, per-category event counts over a window.
create or replace function public.daily_event_stats(p_days int default 30)
returns table (day date, category text, n bigint)
language plpgsql security definer set search_path to '' as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  return query
    select (e.occurred_at at time zone 'UTC')::date as day, e.category, count(*)::bigint
    from public.app_events e
    where e.occurred_at >= now() - make_interval(days => greatest(1, least(p_days, 365)))
    group by 1, 2
    order by 1 desc, 2;
end; $function$;
revoke all on function public.daily_event_stats(int) from public, anon;
grant execute on function public.daily_event_stats(int) to authenticated;

-- A live market snapshot: supply/demand-ish counts staff can read at a glance.
create or replace function public.market_stats()
returns table (metric text, label text, n bigint)
language plpgsql security definer set search_path to '' as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  return query
    -- Open roles by employment type (demand).
    select 'open_roles_by_type'::text, coalesce(jo.employment_type, 'unknown'), count(*)::bigint
      from public.job_orders jo where jo.status = 'open' group by jo.employment_type
    union all
    -- Totals (supply vs demand headline).
    select 'totals'::text, 'open_roles', count(*)::bigint from public.job_orders where status = 'open'
    union all
    select 'totals'::text, 'candidates', count(*)::bigint from public.candidates
    union all
    select 'totals'::text, 'active_placements', count(*)::bigint from public.placements where status = 'active'
    order by 1, 2;
end; $function$;
revoke all on function public.market_stats() from public, anon;
grant execute on function public.market_stats() to authenticated;
