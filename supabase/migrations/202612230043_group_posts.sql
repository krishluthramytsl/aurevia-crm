-- Group discussions: posts visible to members of the group.
create table if not exists public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists group_posts_group_idx on public.group_posts (group_id, created_at desc);

alter table public.group_posts enable row level security;
revoke all on public.group_posts from anon, authenticated;
grant select, insert on public.group_posts to authenticated;

-- Members read and write; writes are as yourself.
drop policy if exists group_posts_select on public.group_posts;
create policy group_posts_select on public.group_posts for select to authenticated
  using (exists (select 1 from public.group_members m where m.group_id = group_posts.group_id and m.profile_id = (select auth.uid())));

drop policy if exists group_posts_insert on public.group_posts;
create policy group_posts_insert on public.group_posts for insert to authenticated
  with check (author = (select auth.uid())
    and exists (select 1 from public.group_members m where m.group_id = group_posts.group_id and m.profile_id = (select auth.uid())));

-- Recent posts across the groups I belong to, with author name.
create or replace function public.group_feed(p_limit int default 100)
returns table (id uuid, group_id uuid, group_name text, author_name text, body text, created_at timestamptz)
language sql security definer set search_path to ''
as $function$
  select gp.id, gp.group_id, g.name, pr.full_name, gp.body, gp.created_at
  from public.group_posts gp
  join public.groups g on g.id = gp.group_id
  join public.profiles pr on pr.id = gp.author
  where exists (select 1 from public.group_members m where m.group_id = gp.group_id and m.profile_id = auth.uid())
  order by gp.created_at desc
  limit greatest(1, least(p_limit, 300));
$function$;
grant execute on function public.group_feed(int) to authenticated;
