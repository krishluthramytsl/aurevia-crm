-- Public employer-brand badges: KYC-verified + submission response rate.
-- Definer so the anon company page can read aggregate signals without exposing
-- the underlying clients/submissions rows.
create or replace function public.company_badges(p_client_id uuid)
returns table(verified boolean, responded int, total int, response_rate int)
language sql security definer set search_path='' as $$
  select
    coalesce((select c.kyc_status = 'verified' from public.clients c where c.id = p_client_id), false),
    r.responded::int,
    r.total::int,
    case when r.total > 0 then round(r.responded * 100.0 / r.total)::int else null end
  from (
    select
      count(*) filter (where s.client_decision is not null and s.client_decision <> 'pending') as responded,
      count(*) as total
    from public.submissions s
    join public.job_orders j on j.id = s.job_order_id
    where j.client_id = p_client_id
  ) r;
$$;
revoke all on function public.company_badges(uuid) from public;
grant execute on function public.company_badges(uuid) to anon, authenticated;
