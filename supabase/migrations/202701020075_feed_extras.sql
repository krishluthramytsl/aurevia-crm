-- Item 86: feed reposts + engagement ranking + moderation.

alter table public.posts
  add column if not exists repost_of uuid references public.posts(id) on delete cascade,
  add column if not exists hidden boolean not null default false;

-- Community reports on a post; only staff read the queue.
create table if not exists public.post_reports (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  reporter uuid not null references public.profiles(id) on delete cascade,
  reason text check (reason is null or length(reason) <= 500),
  created_at timestamptz not null default now()
);
alter table public.post_reports enable row level security;
revoke all on public.post_reports from anon, authenticated;
grant select, insert on public.post_reports to authenticated;
drop policy if exists reports_insert on public.post_reports;
create policy reports_insert on public.post_reports for insert to authenticated
  with check (reporter = (select auth.uid()));
drop policy if exists reports_staff_select on public.post_reports;
create policy reports_staff_select on public.post_reports for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));

-- Staff hides/unhides a post (posts has no update grant, so this is definer).
create or replace function public.moderate_post(p_post uuid, p_hidden boolean)
returns void language plpgsql security definer set search_path to '' as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  update public.posts set hidden = p_hidden where id = p_post;
  if not found then raise exception 'Post not found'; end if;
  insert into public.audit_events (actor, action, record_id)
    values (auth.uid(), case when p_hidden then 'post.hidden' else 'post.unhidden' end, p_post);
end;
$function$;
grant execute on function public.moderate_post(uuid, boolean) to authenticated;

-- Ranked feed: hidden posts excluded, ordered by a time-decayed engagement
-- score (likes + 2*comments), repost origin surfaced.
drop function if exists public.feed_posts(int);
create or replace function public.feed_posts(p_limit int default 50)
returns table (id uuid, author_name text, body text, created_at timestamptz,
  likes bigint, comments bigint, liked boolean,
  repost_of uuid, orig_author_name text, orig_body text, score double precision)
language sql security definer set search_path to ''
as $function$
  with base as (
    select p.id, pr.full_name as author_name, p.body, p.created_at, p.repost_of,
      (select count(*) from public.post_reactions r where r.post_id = p.id) as likes,
      (select count(*) from public.post_comments c where c.post_id = p.id) as comments,
      exists (select 1 from public.post_reactions r where r.post_id = p.id and r.profile_id = auth.uid()) as liked
    from public.posts p
    join public.profiles pr on pr.id = p.author
    where p.hidden = false
  )
  select b.id, b.author_name, b.body, b.created_at, b.likes, b.comments, b.liked,
    b.repost_of, opr.full_name as orig_author_name, op.body as orig_body,
    (b.likes + 2*b.comments + 1)::double precision
      / power(extract(epoch from (now() - b.created_at))/3600.0 + 2.0, 1.5) as score
  from base b
  left join public.posts op on op.id = b.repost_of
  left join public.profiles opr on opr.id = op.author
  order by score desc
  limit greatest(1, least(p_limit, 200));
$function$;
grant execute on function public.feed_posts(int) to authenticated;
