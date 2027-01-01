-- Link a support ticket to the record it concerns.
alter table public.support_tickets
  add column if not exists related_kind text check (related_kind in ('candidate','job','placement','client')),
  add column if not exists related_id uuid;
