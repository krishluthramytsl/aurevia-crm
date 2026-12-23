-- Convert a submission into a placement (submission -> placement lifecycle link).
create or replace function public.place_submission(
  p_submission uuid,
  p_start date,
  p_bill numeric default null,
  p_pay numeric default null
)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if exists (select 1 from public.placements where submission_id = p_submission) then
    raise exception 'Already placed';
  end if;

  insert into public.placements (submission_id, candidate_id, job_order_id, client_id, start_date, bill_rate, pay_rate, status, created_by)
  select s.id, s.candidate_id, s.job_order_id, j.client_id, p_start, p_bill, p_pay, 'active', auth.uid()
  from public.submissions s
  join public.job_orders j on j.id = s.job_order_id
  where s.id = p_submission
  returning id into v_id;

  if v_id is null then raise exception 'Submission not found'; end if;

  update public.submissions set stage = 'placed' where id = p_submission;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'placement.created', v_id);
  return v_id;
end;
$function$;
grant execute on function public.place_submission(uuid, date, numeric, numeric) to authenticated;
