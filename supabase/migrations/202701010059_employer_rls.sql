-- Employer self-serve: one employer profile owns one company (clients row) and
-- sees only that company's requests, jobs and applicants. All policies are
-- additive and gated on role = 'employer', so existing staff/candidate access
-- is unchanged.
alter table public.clients
  add column if not exists employer_profile uuid references public.profiles(id);
create index if not exists clients_employer_profile on public.clients(employer_profile);

-- The caller's owned company, or null. Security definer so it can read clients
-- regardless of the caller's own row visibility.
create or replace function app_private.employer_client()
returns uuid language sql stable security definer set search_path='' as $$
  select id from public.clients where employer_profile = auth.uid() limit 1
$$;
revoke all on function app_private.employer_client() from public;
grant execute on function app_private.employer_client() to authenticated;

-- clients: employer reads and edits only their own company row.
drop policy if exists clients_employer_select on public.clients;
create policy clients_employer_select on public.clients for select to authenticated
  using (app_private.current_role() = 'employer' and employer_profile = auth.uid());
drop policy if exists clients_employer_update on public.clients;
create policy clients_employer_update on public.clients for update to authenticated
  using (app_private.current_role() = 'employer' and employer_profile = auth.uid())
  with check (app_private.current_role() = 'employer' and employer_profile = auth.uid());

-- job_requests: employer raises + reads requests for their own company only.
drop policy if exists job_requests_employer_insert on public.job_requests;
create policy job_requests_employer_insert on public.job_requests for insert to authenticated
  with check (app_private.current_role() = 'employer' and requested_by = auth.uid()
    and client_id = app_private.employer_client());
drop policy if exists job_requests_employer_select on public.job_requests;
create policy job_requests_employer_select on public.job_requests for select to authenticated
  using (app_private.current_role() = 'employer' and client_id = app_private.employer_client());

-- job_orders: employer reads only their own company's published orders.
drop policy if exists job_orders_employer_select on public.job_orders;
create policy job_orders_employer_select on public.job_orders for select to authenticated
  using (app_private.current_role() = 'employer' and client_id = app_private.employer_client());

-- job_applications: employer reads applicants to their own company's jobs only.
drop policy if exists job_applications_employer_select on public.job_applications;
create policy job_applications_employer_select on public.job_applications for select to authenticated
  using (app_private.current_role() = 'employer'
    and job_id in (select id from public.job_orders where client_id = app_private.employer_client()));
