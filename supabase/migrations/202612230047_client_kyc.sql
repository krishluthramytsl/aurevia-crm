-- Client KYC fields: India employer identifiers + a manual verification state.
-- Format/checksum is validated in app code (lib/kyc.ts); this stores the values
-- and a staff-set status. No raw Aadhaar is ever stored on a client.
-- Idempotent and re-runnable. clients already has staff-only RLS (admin/super_admin
-- select/insert/update) from 202612120001_crm_staffing.sql, so no new policy is
-- needed: staff update these columns through the existing clients_staff_update.

alter table public.clients add column if not exists gstin text;
alter table public.clients add column if not exists pan text;
alter table public.clients add column if not exists cin text;
alter table public.clients add column if not exists kyc_status text not null default 'unverified';
alter table public.clients add column if not exists kyc_note text;
alter table public.clients add column if not exists kyc_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'clients_kyc_status_check'
  ) then
    alter table public.clients
      add constraint clients_kyc_status_check
      check (kyc_status in ('unverified','pending','verified','rejected'));
  end if;
end $$;

-- Length guards matching the identifier formats (upper-cased by the app).
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'clients_gstin_len') then
    alter table public.clients add constraint clients_gstin_len check (gstin is null or length(gstin) = 15);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'clients_pan_len') then
    alter table public.clients add constraint clients_pan_len check (pan is null or length(pan) = 10);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'clients_cin_len') then
    alter table public.clients add constraint clients_cin_len check (cin is null or length(cin) = 21);
  end if;
end $$;
