-- Let admins see unassigned enrollments so they can claim them.
-- super_admin: all; admin: own OR unassigned; user: own (candidate_id = auth.uid()).
drop policy if exists scoped_enrollments on public.enrollments;
create policy scoped_enrollments on public.enrollments for select
  using (
    ((select app_private.current_role()) = 'super_admin')
    or (((select app_private.current_role()) = 'admin')
        and (assigned_to = (select auth.uid()) or assigned_to is null))
    or (((select app_private.current_role()) = 'user')
        and (candidate_id = (select auth.uid())))
  );
