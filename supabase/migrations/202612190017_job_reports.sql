create table public.job_reports (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.job_orders on delete restrict,
  reporter uuid references public.profiles on delete set null,
  reason text not null check(reason in ('Scam or fee request','Misleading details','Discrimination','Other')),
  details text not null check(length(trim(details)) between 1 and 1500),
  created_at timestamptz not null default now(),
  decision text check(decision in ('Dismissed','Unpublished')),
  reviewed_by uuid references public.profiles on delete set null,
  reviewed_at timestamptz
);
create unique index one_pending_report on public.job_reports(job_id,reporter) where decision is null;
alter table public.job_reports enable row level security;
revoke all on public.job_reports from public,anon,authenticated;
grant select on public.job_reports to authenticated;
create policy staff_reports on public.job_reports for select to authenticated
  using (app_private.current_role() in ('admin','super_admin'));

create function public.report_job(p_job uuid,p_reason text,p_details text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if app_private.current_role() is distinct from 'user' then raise exception 'Candidate required'; end if;
  perform 1 from public.job_orders where id=p_job and status='open' and openings>0
    and public_summary is not null for share;
  if not found then raise exception 'Listing unavailable'; end if;
  insert into public.job_reports(job_id,reporter,reason,details)
    values(p_job,auth.uid(),p_reason,trim(p_details));
end $$;

create function public.resolve_job_report(p_id uuid,p_decision text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_job uuid;
begin
  if (app_private.current_role() in ('admin','super_admin')) is not true then raise exception 'Staff required'; end if;
  if p_decision is null then raise exception 'Decision required'; end if;
  update public.job_reports set decision=p_decision,reviewed_by=auth.uid(),reviewed_at=now()
    where id=p_id and decision is null returning job_id into v_job;
  if not found then raise exception 'Report unavailable'; end if;
  if p_decision='Unpublished' then
    update public.job_orders set public_summary=null where id=v_job;
  end if;
  insert into public.audit_events(actor,action,record_id) values(auth.uid(),'job_report.'||p_decision,p_id);
  return v_job;
end $$;
revoke all on function public.report_job(uuid,text,text), public.resolve_job_report(uuid,text) from public,anon;
grant execute on function public.report_job(uuid,text,text), public.resolve_job_report(uuid,text) to authenticated;
