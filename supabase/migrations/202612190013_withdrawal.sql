alter table public.job_applications drop constraint job_applications_status_check,
  add constraint job_applications_status_check
  check (status in ('Received','Reviewing','Shortlisted','Declined','Withdrawn'));

-- Also protects the existing review RPC against concurrent or forged changes.
create function app_private.guard_withdrawal() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.status='Withdrawn' or (new.status='Withdrawn' and
    (old.status='Declined' or old.applicant is distinct from auth.uid()
     or app_private.current_role() is distinct from 'user')) then
    raise exception 'Invalid application change';
  end if;
  return new;
end $$;
create trigger guard_withdrawal before update on public.job_applications
  for each row execute function app_private.guard_withdrawal();

create function public.withdraw_application(p_job uuid,p_revision int)
returns void language plpgsql security definer set search_path='' as $$
begin
  update public.job_applications set status='Withdrawn',revision=revision+1
    where job_id=p_job and applicant=auth.uid() and revision=p_revision;
  if not found then raise exception 'Application changed'; end if;
  insert into public.audit_events(actor,action,record_id)
    values(auth.uid(),'application.withdrawn',p_job);
end $$;
revoke all on function public.withdraw_application(uuid,int) from public,anon;
grant execute on function public.withdraw_application(uuid,int) to authenticated;
create index applications_inbox on public.job_applications(status,created_at desc,job_id,applicant);
create index applications_candidate on public.job_applications(applicant,created_at desc);
