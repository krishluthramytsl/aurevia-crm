-- Candidate-declared work eligibility on their job preferences.
alter table public.job_preferences
  add column if not exists work_eligibility text
    check (work_eligibility is null or work_eligibility in ('citizen','work_permit','need_sponsorship','other'));
