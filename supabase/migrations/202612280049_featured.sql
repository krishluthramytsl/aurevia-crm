-- Job promotion: staff can feature an open role so it ranks first and shows a
-- badge on the public board.
alter table public.job_orders
  add column if not exists featured boolean not null default false;

-- Recreate list_open_jobs to return + rank by featured. Return type changes, so
-- drop first (callers only read columns, so the extra column is backward-safe).
drop function if exists public.list_open_jobs();
create function public.list_open_jobs()
returns table(id uuid, title text, location text, employment_type text, openings int, summary text, featured boolean)
language sql stable security definer set search_path='' as $$
  select id, title, location, employment_type, openings, public_summary, featured
  from public.job_orders
  where public_summary is not null and status = 'open' and openings > 0
  order by featured desc, created_at desc, id
$$;
revoke all on function public.list_open_jobs() from public;
grant execute on function public.list_open_jobs() to anon, authenticated;

-- Staff toggle.
create or replace function public.set_job_featured(p_job uuid, p_on boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if (app_private.current_role() in ('admin','super_admin')) is not true then
    raise exception 'Staff required';
  end if;
  update public.job_orders set featured = coalesce(p_on, false) where id = p_job;
  if not found then raise exception 'Job not found'; end if;
end $$;
revoke all on function public.set_job_featured(uuid, boolean) from public, anon;
grant execute on function public.set_job_featured(uuid, boolean) to authenticated;
