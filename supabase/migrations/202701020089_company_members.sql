-- Item 151: employer team. verifications, company_pages, company_reviews
-- (reviews) and salary_reports (salary_submissions) already exist. Add
-- company_members (employer team), which also covers item 46 "team invite".

create table if not exists public.company_members (
  client_id uuid not null references public.clients(id) on delete cascade,
  member uuid not null references public.profiles(id) on delete cascade,
  company_role text not null default 'recruiter' check (company_role in ('admin','recruiter','viewer')),
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (client_id, member)
);

alter table public.company_members enable row level security;
grant select, insert, update, delete on public.company_members to authenticated;
-- Platform staff: full access.
create policy company_members_staff on public.company_members for all to authenticated
  using (coalesce(app_private.current_role() in ('admin','super_admin'), false))
  with check (coalesce(app_private.current_role() in ('admin','super_admin'), false));
-- The employer who owns the client manages its team.
create policy company_members_owner on public.company_members for all to authenticated
  using (client_id = app_private.employer_client())
  with check (client_id = app_private.employer_client());
-- A member may read their own membership row.
create policy company_members_self_read on public.company_members for select to authenticated
  using (member = auth.uid());

-- Invite a teammate by email to the caller's own company.
create or replace function public.invite_company_member(p_email text, p_role text default 'recruiter')
returns boolean language plpgsql security definer set search_path to '' as $fn$
declare cid uuid; uid uuid; r text;
begin
  cid := app_private.employer_client();
  if cid is null then
    raise exception 'No company for this account' using errcode = '42501';
  end if;
  r := case when p_role in ('admin','recruiter','viewer') then p_role else 'recruiter' end;
  select id into uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if uid is null then return false; end if;
  insert into public.company_members (client_id, member, company_role, invited_by)
    values (cid, uid, r, auth.uid())
    on conflict (client_id, member) do update set company_role = excluded.company_role;
  return true;
end; $fn$;
revoke all on function public.invite_company_member(text, text) from public, anon;
grant execute on function public.invite_company_member(text, text) to authenticated;
