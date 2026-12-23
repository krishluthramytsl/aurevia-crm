-- Hiring need -> job request -> approval -> publish as a job_order.
create table if not exists public.job_requests (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  title text not null check (length(title) between 1 and 200),
  description text check (length(description) <= 8000),
  openings int not null default 1 check (openings between 1 and 9999),
  employment_type text not null default 'fulltime' check (employment_type in ('fulltime','contract','contract_to_hire')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  job_order_id uuid references public.job_orders(id) on delete set null,
  requested_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.job_requests enable row level security;
revoke all on public.job_requests from anon, authenticated;
grant select, insert on public.job_requests to authenticated;

drop policy if exists job_requests_select on public.job_requests;
create policy job_requests_select on public.job_requests for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));

drop policy if exists job_requests_insert on public.job_requests;
create policy job_requests_insert on public.job_requests for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'), false) and requested_by = (select auth.uid()));

-- Approve: create the job_order and link it, or reject. Super-admin only (approval authority).
create or replace function public.decide_job_request(p_id uuid, p_approve boolean)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.job_requests; v_job uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  select * into r from public.job_requests where id = p_id;
  if not found then raise exception 'Not found'; end if;
  if r.status <> 'pending' then raise exception 'Already decided'; end if;

  if p_approve then
    if r.client_id is null then raise exception 'Client required to publish'; end if;
    insert into public.job_orders (client_id, title, description, openings, employment_type, status, created_by, owner)
      values (r.client_id, r.title, r.description, r.openings, r.employment_type, 'open', auth.uid(), auth.uid())
      returning id into v_job;
    update public.job_requests set status = 'approved', job_order_id = v_job where id = p_id;
    insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'job_request.approved', p_id);
  else
    update public.job_requests set status = 'rejected' where id = p_id;
    insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'job_request.rejected', p_id);
  end if;
end;
$function$;
grant execute on function public.decide_job_request(uuid, boolean) to authenticated;
