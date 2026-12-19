-- Existing orders stay private. Staff clear this field to unpublish.
alter table public.job_orders add column public_summary text
  check (length(trim(public_summary)) between 1 and 4000);

create function public.list_open_jobs()
returns table(id uuid,title text,location text,employment_type text,openings int,summary text)
language sql stable security definer set search_path='' as $$
  select id,title,location,employment_type,openings,public_summary
  from public.job_orders where public_summary is not null and status='open' and openings>0
  order by created_at desc,id
$$;
revoke all on function public.list_open_jobs() from public;
grant execute on function public.list_open_jobs() to anon,authenticated;

create table public.job_applications (
  job_id uuid references public.job_orders on delete cascade,
  applicant uuid references public.profiles on delete cascade,
  applicant_name text not null,
  job_title text not null,
  status text not null default 'Received' check(status in ('Received','Reviewing','Shortlisted','Declined')),
  feedback text check(length(feedback)<=1000),
  revision int not null default 0,
  note text not null check(length(trim(note)) between 1 and 1500),
  created_at timestamptz not null default now(),
  primary key(job_id,applicant)
);
alter table public.job_applications enable row level security;
revoke all on public.job_applications from public,anon,authenticated;
grant select on public.job_applications to authenticated;
create policy read_applications on public.job_applications for select to authenticated
  using (applicant=auth.uid() or app_private.current_role() in ('admin','super_admin'));

create function public.apply_for_job(p_job uuid,p_note text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if app_private.current_role() is distinct from 'user' then raise exception 'Candidate required'; end if;
  perform 1 from public.job_orders where id=p_job and public_summary is not null
    and status='open' and openings>0 for share;
  if not found then raise exception 'Job unavailable'; end if;
  insert into public.job_applications(job_id,applicant,applicant_name,job_title,note)
    select p_job,id,coalesce(nullif(full_name,''),'Candidate'),(select title from public.job_orders where id=p_job),trim(p_note)
    from public.profiles where id=auth.uid();
end $$;
revoke all on function public.apply_for_job(uuid,text) from public,anon;
grant execute on function public.apply_for_job(uuid,text) to authenticated;

create function public.review_application(p_job uuid,p_applicant uuid,p_revision int,p_status text,p_feedback text)
returns void language plpgsql security definer set search_path='' as $$
declare v_title text;
begin
  if (app_private.current_role() in ('admin','super_admin')) is not true then raise exception 'Staff required'; end if;
  update public.job_applications set status=p_status,feedback=nullif(trim(p_feedback),''),revision=revision+1
    where job_id=p_job and applicant=p_applicant and revision=p_revision
    returning job_title into v_title;
  if not found then raise exception 'Stale application'; end if;
  insert into public.notifications(profile_id,title,body,link)
    values(p_applicant,'Application update',v_title || ' - ' || p_status,'/portal/applications');
  insert into public.audit_events(actor,action,record_id) values(auth.uid(),'application.'||p_status,p_job);
end $$;
revoke all on function public.review_application(uuid,uuid,int,text,text) from public,anon;
grant execute on function public.review_application(uuid,uuid,int,text,text) to authenticated;
