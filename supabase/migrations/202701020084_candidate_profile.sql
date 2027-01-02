-- Item 150: candidate profile depth — experiences, educations, skills (taxonomy),
-- languages, certifications, blocked_companies, visibility. Keyed by the
-- candidate's profile id (auth.uid()), consistent with job_preferences.
-- Embedding/pgvector stays deferred.

create table if not exists public.candidate_experiences (
  id uuid primary key default gen_random_uuid(),
  candidate uuid not null references public.profiles(id) on delete cascade,
  company text not null check (length(trim(company)) between 1 and 160),
  title text not null check (length(trim(title)) between 1 and 160),
  start_date date,
  end_date date,
  is_current boolean not null default false,
  summary text check (summary is null or length(summary) <= 2000),
  created_at timestamptz not null default now()
);
create index if not exists candidate_experiences_candidate_idx on public.candidate_experiences (candidate);

create table if not exists public.candidate_educations (
  id uuid primary key default gen_random_uuid(),
  candidate uuid not null references public.profiles(id) on delete cascade,
  institution text not null check (length(trim(institution)) between 1 and 160),
  degree text check (degree is null or length(degree) <= 120),
  field text check (field is null or length(field) <= 120),
  start_year int check (start_year is null or start_year between 1950 and 2100),
  end_year int check (end_year is null or end_year between 1950 and 2100),
  grade text check (grade is null or length(grade) <= 60),
  created_at timestamptz not null default now()
);
create index if not exists candidate_educations_candidate_idx on public.candidate_educations (candidate);

create table if not exists public.candidate_skills (
  candidate uuid not null references public.profiles(id) on delete cascade,
  term_id uuid not null references public.taxonomy_terms(id) on delete cascade,
  level text not null default 'intermediate' check (level in ('beginner','intermediate','advanced','expert')),
  years numeric(4,1) check (years is null or years between 0 and 60),
  primary key (candidate, term_id)
);

create table if not exists public.candidate_languages (
  candidate uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 60),
  proficiency text not null default 'professional' check (proficiency in ('basic','conversational','professional','native')),
  primary key (candidate, name)
);

create table if not exists public.candidate_certifications (
  id uuid primary key default gen_random_uuid(),
  candidate uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 160),
  issuer text check (issuer is null or length(issuer) <= 120),
  year int check (year is null or year between 1950 and 2100),
  url text check (url is null or length(url) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists candidate_certifications_candidate_idx on public.candidate_certifications (candidate);

create table if not exists public.blocked_companies (
  candidate uuid not null references public.profiles(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (candidate, client_id)
);

-- Visibility: whether the candidate is discoverable in talent search.
alter table public.job_preferences
  add column if not exists visibility text not null default 'listed' check (visibility in ('listed','hidden'));

-- RLS: candidate owns own rows; staff read all.
do $$
declare t text;
begin
  foreach t in array array[
    'candidate_experiences','candidate_educations','candidate_skills',
    'candidate_languages','candidate_certifications','blocked_companies'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %1$s_own on public.%1$I for all to authenticated
      using (candidate = auth.uid()) with check (candidate = auth.uid())$p$, t);
    execute format($p$create policy %1$s_staff_read on public.%1$I for select to authenticated
      using (coalesce(app_private.current_role() in ('admin','super_admin'), false))$p$, t);
  end loop;
end $$;
