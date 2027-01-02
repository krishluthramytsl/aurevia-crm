-- Item 23: richer candidate compensation fields.
-- annual_ctc + notice_days already exist; add current/expected + fixed/variable
-- split and a buyout flag.
alter table public.job_preferences
  add column if not exists current_ctc bigint check (current_ctc is null or current_ctc between 0 and 1000000000),
  add column if not exists expected_ctc bigint check (expected_ctc is null or expected_ctc between 0 and 1000000000),
  add column if not exists fixed_ctc bigint check (fixed_ctc is null or fixed_ctc between 0 and 1000000000),
  add column if not exists variable_ctc bigint check (variable_ctc is null or variable_ctc between 0 and 1000000000),
  add column if not exists buyout boolean not null default false;
