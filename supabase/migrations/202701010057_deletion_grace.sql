-- 30-day delete grace: every deletion request carries a purge_after date; a
-- nightly job (or staff) calls purge_due_deletions() to anonymise PII once the
-- grace window passes.
alter table public.deletion_requests
  add column if not exists purge_after timestamptz not null default (now() + interval '30 days');
update public.deletion_requests
  set purge_after = created_at + interval '30 days'
  where purge_after is null;

create or replace function public.purge_due_deletions()
returns int language plpgsql security definer set search_path='' as $$
declare n int;
begin
  if (app_private.current_role() in ('admin','super_admin')) is not true then
    raise exception 'Staff required';
  end if;
  -- Anonymise the profile and scrub applicant names for each due request.
  update public.profiles p set full_name = 'Deleted user', active = false
  from public.deletion_requests r
  where r.profile_id = p.id and r.status in ('pending','approved') and r.purge_after < now();

  update public.job_applications ja set applicant_name = 'Deleted user'
  where ja.applicant in (
    select profile_id from public.deletion_requests
    where status in ('pending','approved') and purge_after < now()
  );

  update public.deletion_requests set status = 'purged'
  where status in ('pending','approved') and purge_after < now();
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.purge_due_deletions() from public, anon;
grant execute on function public.purge_due_deletions() to authenticated;
