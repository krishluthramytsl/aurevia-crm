-- Auto-merge duplicate candidates: reassign child rows from p_from to p_into,
-- dropping rows that would collide with a unique constraint, then delete p_from.
create or replace function public.merge_candidates(p_from uuid, p_into uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_from = p_into then raise exception 'Cannot merge a candidate into itself'; end if;
  if not exists (select 1 from public.candidates where id = p_from) then raise exception 'Source candidate not found'; end if;
  if not exists (select 1 from public.candidates where id = p_into) then raise exception 'Target candidate not found'; end if;

  -- submissions: unique(job_order_id, candidate_id) — drop the duplicate's row when
  -- the survivor is already submitted to that job, otherwise reassign.
  delete from public.submissions s
    where s.candidate_id = p_from
      and exists (select 1 from public.submissions t where t.candidate_id = p_into and t.job_order_id = s.job_order_id);
  update public.submissions set candidate_id = p_into where candidate_id = p_from;

  -- talent_pool: unique(candidate_id, tag) — same collision rule.
  delete from public.talent_pool tp
    where tp.candidate_id = p_from
      and exists (select 1 from public.talent_pool t2 where t2.candidate_id = p_into and t2.tag = tp.tag);
  update public.talent_pool set candidate_id = p_into where candidate_id = p_from;

  -- no composite unique on these: straight reassign.
  update public.placements set candidate_id = p_into where candidate_id = p_from;
  update public.candidate_documents set candidate_id = p_into where candidate_id = p_from;

  delete from public.candidates where id = p_from;
end $$;
revoke all on function public.merge_candidates(uuid, uuid) from public, anon;
grant execute on function public.merge_candidates(uuid, uuid) to authenticated;
