-- Help centre: staff author articles; published ones are public.
create table if not exists public.help_articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,80}$'),
  title text not null check (length(title) between 1 and 200),
  body text not null check (length(body) between 1 and 20000),
  category text not null default 'general' check (length(category) between 1 and 60),
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.help_articles enable row level security;

drop policy if exists help_select on public.help_articles;
create policy help_select on public.help_articles for select using (
  published or coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
);

create or replace function public.upsert_help_article(
  p_slug text, p_title text, p_body text, p_category text, p_published boolean
) returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.help_articles (slug, title, body, category, published, created_by)
    values (p_slug, p_title, p_body, coalesce(nullif(p_category, ''), 'general'), coalesce(p_published, false), auth.uid())
    on conflict (slug) do update
      set title = excluded.title, body = excluded.body, category = excluded.category,
          published = excluded.published, updated_at = now()
    returning id into v_id;
  return v_id;
end;
$function$;
grant execute on function public.upsert_help_article(text, text, text, text, boolean) to authenticated;
