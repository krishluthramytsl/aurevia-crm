-- Aurevia CRM staffing/pipeline module: clients, client_contacts, job_orders,
-- submissions, placements, activities, candidate_documents, notifications,
-- plus a security-definer lead->candidate conversion RPC.
-- Idempotent and re-runnable. RLS enabled on every new table.
-- Staff-scoped: visible/insertable/updatable only when the caller's role is
-- 'admin' or 'super_admin' (notifications are the one exception — owner-scoped).
-- Follows the security-definer + grant + app_private.current_role() patterns of the
-- earlier migrations (202612090001_initial.sql, 202612100001_crm.sql, 202612110001_crm_modules.sql):
-- revoke all from anon/authenticated, grant select/insert/update, drop-then-create policies,
-- fully-qualified public. names, set search_path = '' on the definer function.

-- ============================================================
-- Clients (company account)
-- ============================================================
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 160),
  industry text check (length(industry) <= 120),
  website text check (length(website) <= 300),
  status text not null default 'prospect' check (status in ('active','prospect','inactive')),
  location text check (length(location) <= 160),
  notes text check (length(notes) <= 4000),
  owner uuid references public.profiles on delete set null default auth.uid(),
  created_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists clients_created_idx on public.clients (created_at desc, id);
create index if not exists clients_status_idx on public.clients (status, created_at desc);
alter table public.clients enable row level security;
revoke all on public.clients from anon, authenticated;
grant select, insert, update on public.clients to authenticated;
drop policy if exists clients_staff_select on public.clients;
create policy clients_staff_select on public.clients for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists clients_staff_insert on public.clients;
create policy clients_staff_insert on public.clients for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and created_by = (select auth.uid()));
drop policy if exists clients_staff_update on public.clients;
create policy clients_staff_update on public.clients for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Client contacts
-- ============================================================
create table if not exists public.client_contacts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  name text not null check (length(name) between 1 and 120),
  title text check (length(title) <= 120),
  email text check (length(email) <= 254),
  phone text check (length(phone) <= 40),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists client_contacts_client_idx on public.client_contacts (client_id, created_at desc);
alter table public.client_contacts enable row level security;
revoke all on public.client_contacts from anon, authenticated;
grant select, insert, update on public.client_contacts to authenticated;
drop policy if exists client_contacts_staff_select on public.client_contacts;
create policy client_contacts_staff_select on public.client_contacts for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists client_contacts_staff_insert on public.client_contacts;
create policy client_contacts_staff_insert on public.client_contacts for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists client_contacts_staff_update on public.client_contacts;
create policy client_contacts_staff_update on public.client_contacts for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Job orders (requisition)
-- ============================================================
create table if not exists public.job_orders (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients on delete cascade,
  title text not null check (length(title) between 1 and 200),
  location text check (length(location) <= 160),
  employment_type text not null default 'fulltime' check (employment_type in ('fulltime','contract','contract_to_hire')),
  openings int not null default 1 check (openings between 0 and 9999),
  min_rate numeric(12,2) check (min_rate >= 0),
  max_rate numeric(12,2) check (max_rate >= 0),
  status text not null default 'open' check (status in ('open','on_hold','filled','closed')),
  description text check (length(description) <= 8000),
  priority text not null default 'medium' check (priority in ('low','medium','high')),
  owner uuid references public.profiles on delete set null default auth.uid(),
  created_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists job_orders_client_idx on public.job_orders (client_id, created_at desc);
create index if not exists job_orders_status_idx on public.job_orders (status, priority, created_at desc);
alter table public.job_orders enable row level security;
revoke all on public.job_orders from anon, authenticated;
grant select, insert, update on public.job_orders to authenticated;
drop policy if exists job_orders_staff_select on public.job_orders;
create policy job_orders_staff_select on public.job_orders for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists job_orders_staff_insert on public.job_orders;
create policy job_orders_staff_insert on public.job_orders for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and created_by = (select auth.uid()));
drop policy if exists job_orders_staff_update on public.job_orders;
create policy job_orders_staff_update on public.job_orders for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Submissions (candidate -> job order)
-- ============================================================
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  job_order_id uuid not null references public.job_orders on delete cascade,
  candidate_id uuid not null references public.candidates on delete cascade,
  stage text not null default 'submitted' check (stage in ('submitted','screening','interview','offer','rejected','placed')),
  rate numeric(12,2) check (rate >= 0),
  notes text check (length(notes) <= 4000),
  submitted_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  unique (job_order_id, candidate_id)
);
create index if not exists submissions_job_idx on public.submissions (job_order_id, created_at desc);
create index if not exists submissions_candidate_idx on public.submissions (candidate_id, created_at desc);
create index if not exists submissions_stage_idx on public.submissions (stage, created_at desc);
alter table public.submissions enable row level security;
revoke all on public.submissions from anon, authenticated;
grant select, insert, update on public.submissions to authenticated;
drop policy if exists submissions_staff_select on public.submissions;
create policy submissions_staff_select on public.submissions for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists submissions_staff_insert on public.submissions;
create policy submissions_staff_insert on public.submissions for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and submitted_by = (select auth.uid()));
drop policy if exists submissions_staff_update on public.submissions;
create policy submissions_staff_update on public.submissions for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Placements
-- ============================================================
create table if not exists public.placements (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid references public.submissions on delete set null,
  candidate_id uuid references public.candidates on delete set null,
  job_order_id uuid references public.job_orders on delete set null,
  client_id uuid references public.clients on delete set null,
  start_date date,
  end_date date,
  bill_rate numeric(12,2) check (bill_rate >= 0),
  pay_rate numeric(12,2) check (pay_rate >= 0),
  revenue numeric(14,2) check (revenue >= 0),
  status text not null default 'active' check (status in ('active','completed','backed_out','refund')),
  created_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists placements_created_idx on public.placements (created_at desc, id);
create index if not exists placements_status_idx on public.placements (status, start_date desc);
create index if not exists placements_client_idx on public.placements (client_id, created_at desc);
alter table public.placements enable row level security;
revoke all on public.placements from anon, authenticated;
grant select, insert, update on public.placements to authenticated;
drop policy if exists placements_staff_select on public.placements;
create policy placements_staff_select on public.placements for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists placements_staff_insert on public.placements;
create policy placements_staff_insert on public.placements for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and created_by = (select auth.uid()));
drop policy if exists placements_staff_update on public.placements;
create policy placements_staff_update on public.placements for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Activities (timeline for leads/candidates/clients/jobs/submissions)
-- ============================================================
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('lead','candidate','client','job_order','submission')),
  entity_id uuid not null,
  kind text not null default 'note' check (kind in ('note','call','email','status_change','meeting')),
  body text check (length(body) <= 4000),
  created_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists activities_entity_idx on public.activities (entity_type, entity_id, created_at desc);
alter table public.activities enable row level security;
revoke all on public.activities from anon, authenticated;
grant select, insert, update on public.activities to authenticated;
drop policy if exists activities_staff_select on public.activities;
create policy activities_staff_select on public.activities for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists activities_staff_insert on public.activities;
create policy activities_staff_insert on public.activities for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and created_by = (select auth.uid()));
drop policy if exists activities_staff_update on public.activities;
create policy activities_staff_update on public.activities for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Candidate documents (metadata only; file_url holds a URL/path string, no bucket)
-- ============================================================
create table if not exists public.candidate_documents (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.candidates on delete cascade,
  doc_type text not null default 'other' check (doc_type in ('resume','visa','id','offer','other')),
  file_name text not null check (length(file_name) between 1 and 300),
  file_url text not null check (length(file_url) between 1 and 2000),
  uploaded_by uuid references public.profiles on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists candidate_documents_candidate_idx on public.candidate_documents (candidate_id, created_at desc);
alter table public.candidate_documents enable row level security;
revoke all on public.candidate_documents from anon, authenticated;
grant select, insert, update on public.candidate_documents to authenticated;
drop policy if exists candidate_documents_staff_select on public.candidate_documents;
create policy candidate_documents_staff_select on public.candidate_documents for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists candidate_documents_staff_insert on public.candidate_documents;
create policy candidate_documents_staff_insert on public.candidate_documents for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false) and uploaded_by = (select auth.uid()));
drop policy if exists candidate_documents_staff_update on public.candidate_documents;
create policy candidate_documents_staff_update on public.candidate_documents for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Notifications (owner-scoped: a user sees/updates only their own rows; any staff may insert)
-- ============================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles on delete cascade,
  title text not null check (length(title) between 1 and 200),
  body text check (length(body) <= 2000),
  link text check (length(link) <= 500),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notifications_profile_idx on public.notifications (profile_id, read, created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon, authenticated;
grant select, insert, update on public.notifications to authenticated;
drop policy if exists notifications_own_select on public.notifications;
create policy notifications_own_select on public.notifications for select to authenticated
  using (profile_id = (select auth.uid()));
drop policy if exists notifications_staff_insert on public.notifications;
create policy notifications_staff_insert on public.notifications for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists notifications_own_update on public.notifications;
create policy notifications_own_update on public.notifications for update to authenticated
  using (profile_id = (select auth.uid())) with check (profile_id = (select auth.uid()));

-- ============================================================
-- Lead -> candidate conversion (staff-only, security definer)
-- Inserts a candidates row from a lead and logs an audit_event.
-- ============================================================
create or replace function public.convert_lead_to_candidate(p_lead_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  r public.account_role := app_private.current_role();
  l public.leads%rowtype;
  new_id uuid;
begin
  if coalesce(r in ('admin','super_admin'),false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  select * into l from public.leads where id = p_lead_id;
  if not found then
    raise exception 'Lead not found';
  end if;
  insert into public.candidates(name, contact, email, domain, visa_status, timezone, created_by)
  values (l.name, l.phone, l.email, l.domain, l.visa_status, l.timezone, auth.uid())
  returning id into new_id;
  insert into public.audit_events(actor, action, record_id) values (auth.uid(), 'lead.converted', new_id);
  return new_id;
end;
$$;
revoke all on function public.convert_lead_to_candidate(uuid) from public, anon;
grant execute on function public.convert_lead_to_candidate(uuid) to authenticated;
