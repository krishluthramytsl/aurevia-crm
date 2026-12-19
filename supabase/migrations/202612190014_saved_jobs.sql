create table public.saved_jobs (
  candidate uuid references public.profiles on delete cascade,
  job_id uuid references public.job_orders on delete cascade,
  saved_title text not null,
  saved_at timestamptz not null default now(),
  primary key(candidate,job_id)
);
alter table public.saved_jobs enable row level security;
revoke all on public.saved_jobs from public,anon,authenticated;
grant select on public.saved_jobs to authenticated;
create policy own_bookmarks on public.saved_jobs for select to authenticated
  using (candidate=auth.uid() and app_private.current_role()='user');

create function public.set_saved_job(p_job uuid,p_save boolean)
returns void language plpgsql security definer set search_path='' as $$
begin
  if app_private.current_role() is distinct from 'user' then raise exception 'Candidate required'; end if;
  if p_save then
    insert into public.saved_jobs(candidate,job_id,saved_title)
      select auth.uid(),id,title from public.job_orders
      where id=p_job and status='open' and openings>0 and public_summary is not null
      on conflict(candidate,job_id) do nothing;
    if not found and not exists(select 1 from public.saved_jobs where candidate=auth.uid() and job_id=p_job)
      then raise exception 'Listing unavailable'; end if;
  else
    delete from public.saved_jobs where candidate=auth.uid() and job_id=p_job;
  end if;
end $$;
revoke all on function public.set_saved_job(uuid,boolean) from public,anon;
grant execute on function public.set_saved_job(uuid,boolean) to authenticated;

create function public.my_saved_jobs()
returns table(job_id uuid,title text,available boolean,saved_at timestamptz)
language sql stable security definer set search_path='' as $$
  select b.job_id,b.saved_title,(j.status='open' and j.openings>0 and j.public_summary is not null),b.saved_at
  from public.saved_jobs b join public.job_orders j on j.id=b.job_id
  where b.candidate=auth.uid() and app_private.current_role()='user'
  order by b.saved_at desc,b.job_id
$$;
revoke all on function public.my_saved_jobs() from public,anon;
grant execute on function public.my_saved_jobs() to authenticated;
