-- Screening questions per job. Stored as a text[] on the job order; answers are
-- folded into the application note (staff already read it), so no new table.
alter table public.job_orders
  add column if not exists screening_questions text[] not null default '{}';

-- Public: read the questions for a published, open job (so the apply form can show them).
create or replace function public.job_questions(p_job uuid)
returns text[] language sql stable security definer set search_path='' as $$
  select coalesce(screening_questions, '{}')
  from public.job_orders
  where id = p_job and public_summary is not null and status = 'open' and openings > 0
$$;
revoke all on function public.job_questions(uuid) from public;
grant execute on function public.job_questions(uuid) to anon, authenticated;

-- Staff: replace the question set (max 10, each 1..300 chars, blanks dropped).
create or replace function public.set_job_questions(p_job uuid, p_qs text[])
returns void language plpgsql security definer set search_path='' as $$
declare v_clean text[];
begin
  if (app_private.current_role() in ('admin','super_admin')) is not true then
    raise exception 'Staff required';
  end if;
  select array(
    select trim(q) from unnest(coalesce(p_qs,'{}')) q
    where length(trim(q)) between 1 and 300
    limit 10
  ) into v_clean;
  update public.job_orders set screening_questions = v_clean where id = p_job;
  if not found then raise exception 'Job not found'; end if;
end $$;
revoke all on function public.set_job_questions(uuid, text[]) from public, anon;
grant execute on function public.set_job_questions(uuid, text[]) to authenticated;
