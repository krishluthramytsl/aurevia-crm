-- Company Pages & Reviews: staff manage a public-facing profile and moderated reviews per client company.
-- company_pages: one profile per client; candidates/public read only when published.
create table if not exists public.company_pages (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  about text,
  culture text,
  benefits text,
  website text check (website is null or website ~* '^https?://[^[:space:]]+$'),
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (client_id)
);

alter table public.company_pages enable row level security;

drop policy if exists company_pages_select on public.company_pages;
create policy company_pages_select on public.company_pages for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));
drop policy if exists company_pages_published on public.company_pages;
create policy company_pages_published on public.company_pages for select to anon, authenticated
  using (published);

-- company_reviews: candidate/public read only published; staff moderate status.
create table if not exists public.company_reviews (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients(id) on delete cascade,
  author_name text not null,
  rating int not null check (rating between 1 and 5),
  title text,
  body text,
  status text not null default 'pending' check (status in ('pending', 'published', 'rejected')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.company_reviews enable row level security;

drop policy if exists company_reviews_select on public.company_reviews;
create policy company_reviews_select on public.company_reviews for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));
drop policy if exists company_reviews_published on public.company_reviews;
create policy company_reviews_published on public.company_reviews for select to anon, authenticated
  using (status = 'published' and exists (select 1 from public.company_pages p where p.client_id = company_reviews.client_id and p.published));

-- Staff create or update a client's company page.
create or replace function public.upsert_company_page(
  p_client uuid, p_about text, p_culture text, p_benefits text, p_website text, p_published boolean
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.company_pages (client_id, about, culture, benefits, website, published, created_by)
    values (p_client, nullif(p_about, ''), nullif(p_culture, ''), nullif(p_benefits, ''), nullif(p_website, ''), p_published, auth.uid())
    on conflict (client_id) do update
      set about = excluded.about,
          culture = excluded.culture,
          benefits = excluded.benefits,
          website = excluded.website,
          published = excluded.published
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_page.upserted', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.upsert_company_page(uuid, text, text, text, text, boolean) from public, anon;
grant execute on function public.upsert_company_page(uuid, text, text, text, text, boolean) to authenticated;

-- Staff add a review for a client company (starts pending).
create or replace function public.add_company_review(
  p_client uuid, p_author text, p_rating int, p_title text, p_body text
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Invalid rating'; end if;
  insert into public.company_reviews (client_id, author_name, rating, title, body, created_by)
    values (p_client, p_author, p_rating, nullif(p_title, ''), nullif(p_body, ''), auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_review.created', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.add_company_review(uuid, text, int, text, text) from public, anon;
grant execute on function public.add_company_review(uuid, text, int, text, text) to authenticated;

-- Staff moderate a review: publish or reject.
create or replace function public.set_review_status(p_id uuid, p_status text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role();
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_status not in ('pending', 'published', 'rejected') then raise exception 'Invalid status'; end if;
  update public.company_reviews set status = p_status where id = p_id;
  if not found then raise exception 'Review not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_review.' || p_status, p_id);
end;
$function$;
revoke execute on function public.set_review_status(uuid, text) from public, anon;
grant execute on function public.set_review_status(uuid, text) to authenticated;

-- Only the audited functions can write these tables.
revoke all on public.company_pages, public.company_reviews from public, anon, authenticated;
grant select on public.company_pages, public.company_reviews to authenticated;
grant select (id, client_id, about, culture, benefits, website, published) on public.company_pages to anon;
grant select (id, client_id, author_name, rating, title, body, status, created_at) on public.company_reviews to anon;
