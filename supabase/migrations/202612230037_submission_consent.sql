-- Right-to-represent: record the candidate's permission before submitting them.
alter table public.submissions
  add column if not exists consent_to_represent boolean not null default false,
  add column if not exists consent_at timestamptz;
