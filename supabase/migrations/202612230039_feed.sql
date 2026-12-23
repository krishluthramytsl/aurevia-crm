-- Social feed: posts, reactions (like), comments.
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);

create table if not exists public.post_reactions (
  post_id uuid not null references public.posts(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, profile_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists post_comments_post_idx on public.post_comments (post_id, created_at);

alter table public.posts enable row level security;
alter table public.post_reactions enable row level security;
alter table public.post_comments enable row level security;
revoke all on public.posts, public.post_reactions, public.post_comments from anon, authenticated;
grant select, insert on public.posts to authenticated;
grant select, insert, delete on public.post_reactions to authenticated;
grant select, insert on public.post_comments to authenticated;

-- Everyone signed in sees the feed; you write only as yourself.
drop policy if exists posts_select on public.posts;
create policy posts_select on public.posts for select to authenticated using (true);
drop policy if exists posts_insert on public.posts;
create policy posts_insert on public.posts for insert to authenticated with check (author = (select auth.uid()));

drop policy if exists reactions_select on public.post_reactions;
create policy reactions_select on public.post_reactions for select to authenticated using (true);
drop policy if exists reactions_insert on public.post_reactions;
create policy reactions_insert on public.post_reactions for insert to authenticated with check (profile_id = (select auth.uid()));
drop policy if exists reactions_delete on public.post_reactions;
create policy reactions_delete on public.post_reactions for delete to authenticated using (profile_id = (select auth.uid()));

drop policy if exists comments_select on public.post_comments;
create policy comments_select on public.post_comments for select to authenticated using (true);
drop policy if exists comments_insert on public.post_comments;
create policy comments_insert on public.post_comments for insert to authenticated with check (author = (select auth.uid()));

-- Recent feed with author name, like count, comment count, and my-like flag.
create or replace function public.feed_posts(p_limit int default 50)
returns table (id uuid, author_name text, body text, created_at timestamptz, likes bigint, comments bigint, liked boolean)
language sql security definer set search_path to ''
as $function$
  select p.id, pr.full_name, p.body, p.created_at,
    (select count(*) from public.post_reactions r where r.post_id = p.id),
    (select count(*) from public.post_comments c where c.post_id = p.id),
    exists (select 1 from public.post_reactions r where r.post_id = p.id and r.profile_id = auth.uid())
  from public.posts p
  join public.profiles pr on pr.id = p.author
  order by p.created_at desc
  limit greatest(1, least(p_limit, 200));
$function$;
grant execute on function public.feed_posts(int) to authenticated;

-- Toggle my like on a post.
create or replace function public.toggle_reaction(p_post uuid)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if exists (select 1 from public.post_reactions where post_id = p_post and profile_id = auth.uid()) then
    delete from public.post_reactions where post_id = p_post and profile_id = auth.uid();
  else
    insert into public.post_reactions (post_id, profile_id) values (p_post, auth.uid());
  end if;
end;
$function$;
grant execute on function public.toggle_reaction(uuid) to authenticated;
