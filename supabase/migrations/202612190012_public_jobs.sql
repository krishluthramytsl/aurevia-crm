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
  insert into public.job_applications(job_id,applicant,applicant_name,note)
    select p_job,id,coalesce(nullif(full_name,''),'Candidate'),trim(p_note)
    from public.profiles where id=auth.uid();
end $$;
revoke all on function public.apply_for_job(uuid,text) from public,anon;
grant execute on function public.apply_for_job(uuid,text) to authenticated;
