-- Aurevia CRM modules: tasks, notices, attendance, leaves, concerns, candidates,
-- plus lead enrichment columns and an insert RPC for leads.
-- Idempotent and re-runnable. RLS enabled on every new table.
-- Follows the security-definer + grant + app_private.current_role() patterns of the
-- earlier migrations (202612090001_initial.sql, 202612100001_crm.sql).

-- ============================================================
-- Lead enrichment (Lead Management "Create Lead" modal fields)
-- ============================================================
alter table public.leads add column if not exists phone text;
alter table public.leads add column if not exists domain text;
alter table public.leads add column if not exists visa_status text;
alter table public.leads add column if not exists timezone text;
alter table public.leads add column if not exists lead_quality text;
alter table public.leads add column if not exists lead_source text;
alter table public.leads add column if not exists self_generated boolean not null default false;
alter table public.leads add column if not exists linkedin_url text;

-- Staff-only insert RPC (leads stay locked down; no direct insert grant to authenticated).
create or replace function public.create_lead(
  p_name text,
  p_email text,
  p_phone text,
  p_domain text,
  p_visa_status text,
  p_timezone text,
  p_lead_quality text,
  p_lead_source text,
  p_self_generated boolean,
  p_linkedin_url text
) returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  r public.account_role := app_private.current_role();
  new_id uuid;
begin
  if coalesce(r in ('admin','super_admin'),false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  if coalesce(length(p_name),0) < 1 or coalesce(length(p_name),0) > 120 then
    raise exception 'Invalid name';
  end if;
  if coalesce(length(p_email),0) < 3 or coalesce(length(p_email),0) > 254 then
    raise exception 'Invalid email';
  end if;
  insert into public.leads(
    name, email, message, source, status,
    phone, domain, visa_status, timezone, lead_quality, lead_source, self_generated, linkedin_url,
    assigned_to
  ) values (
    p_name, lower(p_email), 'Added via CRM lead desk.',
    coalesce(nullif(p_lead_source,''),'crm'), 'new',
    nullif(p_phone,''), nullif(p_domain,''), nullif(p_visa_status,''), nullif(p_timezone,''),
    nullif(p_lead_quality,''), nullif(p_lead_source,''), coalesce(p_self_generated,false), nullif(p_linkedin_url,''),
    case when coalesce(p_self_generated,false) then auth.uid() else null end
  ) returning id into new_id;
  insert into public.audit_events(actor,action,record_id) values(auth.uid(),'lead.created',new_id);
  return new_id;
end;
$$;
revoke all on function public.create_lead(text,text,text,text,text,text,text,text,boolean,text) from public,anon;
grant execute on function public.create_lead(text,text,text,text,text,text,text,text,boolean,text) to authenticated;

-- ============================================================
-- Tasks (Create Task module)
-- ============================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  task_type text not null default 'general' check (task_type in ('general','support','resume')),
  audience text not null default 'candidate' check (audience in ('candidate','admin_it_hr')),
  category text check (length(category) <= 120),
  title text not null check (length(title) between 1 and 200),
  description text check (length(description) <= 4000),
  priority text not null default 'medium' check (priority in ('low','medium','high','urgent')),
  due_date date,
  send_to text check (length(send_to) <= 200),
  status text not null default 'open' check (status in ('open','in_progress','done')),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists tasks_created_idx on public.tasks (created_at desc, id);
alter table public.tasks enable row level security;
revoke all on public.tasks from anon, authenticated;
grant select, insert on public.tasks to authenticated;
drop policy if exists tasks_staff_select on public.tasks;
create policy tasks_staff_select on public.tasks for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists tasks_staff_insert on public.tasks;
create policy tasks_staff_insert on public.tasks for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and created_by = (select auth.uid()));

-- ============================================================
-- Notices (Home notice board)
-- ============================================================
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 200),
  body text check (length(body) <= 4000),
  pinned boolean not null default false,
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists notices_created_idx on public.notices (pinned desc, created_at desc, id);
alter table public.notices enable row level security;
revoke all on public.notices from anon, authenticated;
grant select, insert on public.notices to authenticated;
drop policy if exists notices_staff_select on public.notices;
create policy notices_staff_select on public.notices for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists notices_admin_insert on public.notices;
create policy notices_admin_insert on public.notices for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and created_by = (select auth.uid()));

-- ============================================================
-- Attendance (Home check-in; HRMS attendance overview)
-- ============================================================
create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  day date not null default current_date,
  status text not null check (status in ('present','wfh','absent','leave')),
  marked_at timestamptz not null default now(),
  unique (profile_id, day)
);
create index if not exists attendance_day_idx on public.attendance (day desc, profile_id);
alter table public.attendance enable row level security;
revoke all on public.attendance from anon, authenticated;
grant select, insert, update on public.attendance to authenticated;
drop policy if exists attendance_select on public.attendance;
create policy attendance_select on public.attendance for select to authenticated
  using (profile_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists attendance_insert_own on public.attendance;
create policy attendance_insert_own on public.attendance for insert to authenticated
  with check (profile_id = (select auth.uid()));
drop policy if exists attendance_update_own on public.attendance;
create policy attendance_update_own on public.attendance for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- ============================================================
-- Leave requests ("Paid Leaves Remaining"; HRMS leaves overview)
-- ============================================================
create table if not exists public.leave_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  leave_type text not null default 'paid' check (leave_type in ('paid','unpaid','sick','casual')),
  start_date date not null,
  end_date date not null,
  days int not null default 1 check (days between 1 and 60),
  reason text check (length(reason) <= 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists leave_requests_idx on public.leave_requests (profile_id, start_date desc);
alter table public.leave_requests enable row level security;
revoke all on public.leave_requests from anon, authenticated;
grant select, insert, update on public.leave_requests to authenticated;
drop policy if exists leave_select on public.leave_requests;
create policy leave_select on public.leave_requests for select to authenticated
  using (profile_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists leave_insert_own on public.leave_requests;
create policy leave_insert_own on public.leave_requests for insert to authenticated
  with check (profile_id = (select auth.uid()));
drop policy if exists leave_admin_update on public.leave_requests;
create policy leave_admin_update on public.leave_requests for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Concerns (My Concerns)
-- ============================================================
create table if not exists public.concerns (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  subject text not null check (length(subject) between 1 and 200),
  category text check (length(category) <= 120),
  description text check (length(description) <= 4000),
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  created_at timestamptz not null default now()
);
create index if not exists concerns_idx on public.concerns (profile_id, created_at desc);
alter table public.concerns enable row level security;
revoke all on public.concerns from anon, authenticated;
grant select, insert on public.concerns to authenticated;
drop policy if exists concerns_select on public.concerns;
create policy concerns_select on public.concerns for select to authenticated
  using (profile_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists concerns_insert_own on public.concerns;
create policy concerns_insert_own on public.concerns for insert to authenticated
  with check (profile_id = (select auth.uid()));

-- ============================================================
-- Candidates (Quick Candidate Enrollment + Candidate Pipeline)
-- ============================================================
create table if not exists public.candidates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  contact text check (length(contact) <= 40),
  secondary_phone text check (length(secondary_phone) <= 40),
  email text check (length(email) <= 254),
  sales_owner uuid references public.profiles on delete set null,
  gender text check (length(gender) <= 20),
  dob date,
  join_date date,
  status text not null default 'active' check (status in ('active','resume','interviewing','placed','backed_out','refund')),
  domain text check (length(domain) <= 120),
  visa_status text check (length(visa_status) <= 60),
  timezone text check (length(timezone) <= 60),
  interviews int not null default 0 check (interviews between 0 and 999),
  senior_recruiter text check (length(senior_recruiter) <= 120),
  app_recruiter text check (length(app_recruiter) <= 120),
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists candidates_idx on public.candidates (created_at desc, id);
alter table public.candidates enable row level security;
revoke all on public.candidates from anon, authenticated;
grant select, insert, update on public.candidates to authenticated;
drop policy if exists candidates_staff_select on public.candidates;
create policy candidates_staff_select on public.candidates for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists candidates_staff_insert on public.candidates;
create policy candidates_staff_insert on public.candidates for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and created_by = (select auth.uid()));
drop policy if exists candidates_staff_update on public.candidates;
create policy candidates_staff_update on public.candidates for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
