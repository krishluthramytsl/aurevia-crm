-- Social layer: candidate/member connections (request -> accept/decline/block).
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references public.profiles(id) on delete cascade,
  addressee uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester <> addressee),
  unique (requester, addressee)
);
create index if not exists connections_addressee_idx on public.connections (addressee, status);
create index if not exists connections_requester_idx on public.connections (requester, status);

alter table public.connections enable row level security;
revoke all on public.connections from anon, authenticated;
grant select, insert on public.connections to authenticated;

drop policy if exists connections_select on public.connections;
create policy connections_select on public.connections for select to authenticated
  using (requester = (select auth.uid()) or addressee = (select auth.uid()));

drop policy if exists connections_insert on public.connections;
create policy connections_insert on public.connections for insert to authenticated
  with check (requester = (select auth.uid()));

-- Send a connection request (idempotent-ish; ignores an existing pair).
create or replace function public.request_connection(p_addressee uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if p_addressee = auth.uid() then raise exception 'Cannot connect to yourself'; end if;
  if exists (
    select 1 from public.connections
    where (requester = auth.uid() and addressee = p_addressee)
       or (requester = p_addressee and addressee = auth.uid())
  ) then return; end if;
  insert into public.connections (requester, addressee) values (auth.uid(), p_addressee);
  insert into public.notifications (profile_id, title, body, link)
    values (p_addressee, 'New connection request', 'Someone wants to connect with you.', '/portal/network');
end;
$function$;
grant execute on function public.request_connection(uuid) to authenticated;

-- Respond to a request addressed to the caller.
create or replace function public.respond_connection(p_id uuid, p_action text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.connections;
begin
  select * into r from public.connections where id = p_id;
  if not found then raise exception 'Not found'; end if;
  if r.addressee <> auth.uid() then raise exception 'Access denied' using errcode = '42501'; end if;
  if p_action = 'accept' then
    update public.connections set status = 'accepted', updated_at = now() where id = p_id;
    insert into public.notifications (profile_id, title, body, link)
      values (r.requester, 'Connection accepted', 'Your connection request was accepted.', '/portal/network');
  elsif p_action = 'block' then
    update public.connections set status = 'blocked', updated_at = now() where id = p_id;
  elsif p_action = 'decline' then
    delete from public.connections where id = p_id;
  else
    raise exception 'Invalid action';
  end if;
end;
$function$;
grant execute on function public.respond_connection(uuid, text) to authenticated;

-- My connections, with the other person's name and which side I am on.
create or replace function public.network_connections()
returns table (id uuid, other_id uuid, other_name text, status text, incoming boolean)
language sql security definer set search_path to ''
as $function$
  select c.id,
         case when c.requester = auth.uid() then c.addressee else c.requester end,
         p.full_name,
         c.status,
         (c.addressee = auth.uid()) as incoming
  from public.connections c
  join public.profiles p
    on p.id = case when c.requester = auth.uid() then c.addressee else c.requester end
  where c.requester = auth.uid() or c.addressee = auth.uid()
  order by c.updated_at desc;
$function$;
grant execute on function public.network_connections() to authenticated;

-- People who opted to be discoverable, excluding me and anyone already linked.
create or replace function public.discoverable_people()
returns table (id uuid, full_name text)
language sql security definer set search_path to ''
as $function$
  select p.id, p.full_name
  from public.profiles p
  join auth.users u on u.id = p.id
  where p.id <> auth.uid()
    and p.active
    and p.role = 'user'
    and coalesce(u.raw_user_meta_data->>'discoverable', 'false') = 'true'
    and not exists (
      select 1 from public.connections c
      where (c.requester = auth.uid() and c.addressee = p.id)
         or (c.requester = p.id and c.addressee = auth.uid())
    )
  order by p.full_name
  limit 50;
$function$;
grant execute on function public.discoverable_people() to authenticated;
