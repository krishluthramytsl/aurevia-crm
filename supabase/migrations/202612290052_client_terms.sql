-- Terms of business per client: the commercials a placement invoice is built on.
alter table public.clients
  add column if not exists fee_pct numeric(5,2) check (fee_pct is null or (fee_pct >= 0 and fee_pct <= 100)),
  add column if not exists payment_terms_days int check (payment_terms_days is null or (payment_terms_days >= 0 and payment_terms_days <= 365)),
  add column if not exists rebate_scale text check (rebate_scale is null or length(rebate_scale) <= 500),
  add column if not exists preferred_supplier boolean not null default false,
  add column if not exists terms_note text check (terms_note is null or length(terms_note) <= 1000);
