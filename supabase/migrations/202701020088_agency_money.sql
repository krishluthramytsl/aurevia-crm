-- Item 159: agency money records. placements already exist. Add invoices,
-- invoice_lines, timesheets, rate_cards, commissions, rebates — record-keeping
-- only. Payment *processing* (UPI / gateway / billing) stays deferred (item 160).
-- All staff-managed.

create table if not exists public.rate_cards (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete cascade,
  role_title text not null check (length(trim(role_title)) between 1 and 160),
  bill_rate numeric(14,2) not null check (bill_rate >= 0),
  pay_rate numeric(14,2) check (pay_rate is null or pay_rate >= 0),
  currency text not null default 'INR' check (length(currency) = 3),
  effective_from date not null default current_date,
  notes text check (notes is null or length(notes) <= 1000),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists rate_cards_client_idx on public.rate_cards (client_id);

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  client_id uuid references public.clients(id) on delete set null,
  number text not null unique,
  status text not null default 'draft' check (status in ('draft','sent','paid','void')),
  issued_on date not null default current_date,
  due_on date,
  currency text not null default 'INR' check (length(currency) = 3),
  notes text check (notes is null or length(notes) <= 2000),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists invoices_client_idx on public.invoices (client_id, issued_on desc);

create table if not exists public.invoice_lines (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  placement_id uuid references public.placements(id) on delete set null,
  description text not null check (length(trim(description)) between 1 and 300),
  quantity numeric(10,2) not null default 1 check (quantity >= 0),
  unit_rate numeric(14,2) not null check (unit_rate >= 0),
  amount numeric(16,2) generated always as (quantity * unit_rate) stored
);
create index if not exists invoice_lines_invoice_idx on public.invoice_lines (invoice_id);

create table if not exists public.timesheets (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  hours numeric(7,2) not null default 0 check (hours >= 0 and hours <= 1000),
  status text not null default 'draft' check (status in ('draft','submitted','approved','rejected')),
  approved_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (period_end >= period_start)
);
create index if not exists timesheets_placement_idx on public.timesheets (placement_id);

create table if not exists public.commissions (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements(id) on delete cascade,
  recruiter uuid references public.profiles(id) on delete set null,
  basis text check (basis is null or length(basis) <= 200),
  rate_pct numeric(5,2) check (rate_pct is null or (rate_pct >= 0 and rate_pct <= 100)),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  status text not null default 'pending' check (status in ('pending','approved','paid')),
  created_at timestamptz not null default now()
);
create index if not exists commissions_placement_idx on public.commissions (placement_id);

create table if not exists public.rebates (
  id uuid primary key default gen_random_uuid(),
  placement_id uuid not null references public.placements(id) on delete cascade,
  reason text not null check (length(trim(reason)) between 1 and 300),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  due_before date,
  status text not null default 'pending' check (status in ('pending','applied','waived')),
  created_at timestamptz not null default now()
);
create index if not exists rebates_placement_idx on public.rebates (placement_id);

-- RLS: staff only.
do $$
declare t text;
begin
  foreach t in array array['rate_cards','invoices','invoice_lines','timesheets','commissions','rebates'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %1$s_staff on public.%1$I for all to authenticated
      using (coalesce(app_private.current_role() in ('admin','super_admin'), false))
      with check (coalesce(app_private.current_role() in ('admin','super_admin'), false))$p$, t);
  end loop;
end $$;
