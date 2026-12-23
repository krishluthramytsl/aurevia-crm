-- One-way follow (asymmetric, unlike mutual connections).
create table if not exists public.follows (
  follower uuid not null references public.profiles(id) on delete cascade,
  followee uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists follows_followee_idx on public.follows (followee);

alter table public.follows enable row level security;
revoke all on public.follows from anon, authenticated;
grant select, insert, delete on public.follows to authenticated;

drop policy if exists follows_select on public.follows;
create policy follows_select on public.follows for select to authenticated
  using (follower = (select auth.uid()) or followee = (select auth.uid()));
drop policy if exists follows_insert on public.follows;
create policy follows_insert on public.follows for insert to authenticated
  with check (follower = (select auth.uid()));
drop policy if exists follows_delete on public.follows;
create policy follows_delete on public.follows for delete to authenticated
  using (follower = (select auth.uid()));

create or replace function public.toggle_follow(p_followee uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if p_followee = auth.uid() then raise exception 'Cannot follow yourself'; end if;
  if exists (select 1 from public.follows where follower = auth.uid() and followee = p_followee) then
    delete from public.follows where follower = auth.uid() and followee = p_followee;
  else
    insert into public.follows (follower, followee) values (auth.uid(), p_followee);
  end if;
end;
$function$;
grant execute on function public.toggle_follow(uuid) to authenticated;

-- Who I follow, with names.
create or replace function public.my_following()
returns table (id uuid, full_name text)
language sql security definer set search_path to ''
as $function$
  select p.id, p.full_name
  from public.follows f
  join public.profiles p on p.id = f.followee
  where f.follower = auth.uid()
  order by p.full_name;
$function$;
grant execute on function public.my_following() to authenticated;
