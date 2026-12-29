-- Structured intake brief on a hiring request: the detail a recruiter needs
-- before working the role.
alter table public.job_requests
  add column if not exists seniority text check (seniority is null or length(seniority) <= 60),
  add column if not exists work_mode text check (work_mode is null or work_mode in ('onsite','hybrid','remote')),
  add column if not exists must_haves text check (must_haves is null or length(must_haves) <= 2000),
  add column if not exists nice_to_haves text check (nice_to_haves is null or length(nice_to_haves) <= 2000),
  add column if not exists target_budget text check (target_budget is null or length(target_budget) <= 120);
