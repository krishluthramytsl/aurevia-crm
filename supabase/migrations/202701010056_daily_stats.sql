-- Daily summary stats. A nightly cron would call refresh_daily_stats(); until
-- that runs, staff refresh on demand from /crm/daily-stats.
create table if not exists public.daily_stats (
  d date primary key,
  open_jobs int not null default 0,
  applications int not null default 0,
  placements int not null default 0,
  new_leads int not null default 0,
  quick_applies int not null default 0,
  refreshed_at timestamptz not null default now()
);
alter table public.daily_stats enable row level security;
revoke all on public.daily_stats from public, anon, authenticated;
grant select on public.daily_stats to authenticated;
create policy daily_stats_read on public.daily_stats for select to authenticated
  using (app_private.current_role() in ('admin','super_admin'));

create or replace function public.refresh_daily_stats()
returns void language plpgsql security definer set search_path='' as $$
begin
  if (app_private.current_role() in ('admin','super_admin')) is not true then
    raise exception 'Staff required';
  end if;
  insert into public.daily_stats (d, open_jobs, applications, placements, new_leads, quick_applies, refreshed_at)
  values (
    current_date,
    (select count(*) from public.job_orders where status = 'open' and openings > 0),
    (select count(*) from public.job_applications where created_at::date = current_date),
    (select count(*) from public.placements where created_at::date = current_date),
    (select count(*) from public.leads where created_at::date = current_date),
    (select count(*) from public.quick_applications where created_at::date = current_date),
    now()
  )
  on conflict (d) do update set
    open_jobs = excluded.open_jobs,
    applications = excluded.applications,
    placements = excluded.placements,
    new_leads = excluded.new_leads,
    quick_applies = excluded.quick_applies,
    refreshed_at = now();
end $$;
revoke all on function public.refresh_daily_stats() from public, anon;
grant execute on function public.refresh_daily_stats() to authenticated;
