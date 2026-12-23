-- People You May Know: discoverable members who share a mutual connection,
-- excluding me and anyone I'm already linked to. Ranked by mutual count.
create or replace function public.people_you_may_know(p_limit int default 20)
returns table (id uuid, full_name text, mutuals bigint)
language sql security definer set search_path to ''
as $function$
  with my_conns as (
    select case when requester = auth.uid() then addressee else requester end as cid
    from public.connections
    where (requester = auth.uid() or addressee = auth.uid()) and status = 'accepted'
  ),
  fof as (
    select case when c.requester in (select cid from my_conns) then c.addressee else c.requester end as pid,
           count(*) as mutuals
    from public.connections c
    where c.status = 'accepted'
      and (c.requester in (select cid from my_conns) or c.addressee in (select cid from my_conns))
    group by 1
  )
  select p.id, p.full_name, f.mutuals
  from fof f
  join public.profiles p on p.id = f.pid
  join auth.users u on u.id = p.id
  where p.id <> auth.uid()
    and p.active
    and p.role = 'user'
    and coalesce(u.raw_user_meta_data->>'discoverable', 'false') = 'true'
    and p.id not in (select cid from my_conns)
    and not exists (
      select 1 from public.connections c
      where (c.requester = auth.uid() and c.addressee = p.id)
         or (c.requester = p.id and c.addressee = auth.uid())
    )
  order by f.mutuals desc, p.full_name
  limit greatest(1, least(p_limit, 50));
$function$;
grant execute on function public.people_you_may_know(int) to authenticated;
