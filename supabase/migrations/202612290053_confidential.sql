-- Confidential posting: list the role publicly but mask the title (staffing
-- clients who don't want their name / exact role on the open board).
alter table public.job_orders
  add column if not exists confidential boolean not null default false;

create or replace function public.list_open_jobs()
returns table(id uuid, title text, location text, employment_type text, openings int, summary text, featured boolean)
language sql stable security definer set search_path='' as $$
  select id,
         case when confidential then 'Confidential role' else title end,
         location, employment_type, openings, public_summary, featured
  from public.job_orders
  where public_summary is not null and status = 'open' and openings > 0
  order by featured desc, created_at desc, id
$$;
revoke all on function public.list_open_jobs() from public;
grant execute on function public.list_open_jobs() to anon, authenticated;

create or replace function public.set_job_confidential(p_job uuid, p_on boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if (app_private.current_role() in ('admin','super_admin')) is not true then
    raise exception 'Staff required';
  end if;
  update public.job_orders set confidential = coalesce(p_on, false) where id = p_job;
  if not found then raise exception 'Job not found'; end if;
end $$;
revoke all on function public.set_job_confidential(uuid, boolean) from public, anon;
grant execute on function public.set_job_confidential(uuid, boolean) to authenticated;
