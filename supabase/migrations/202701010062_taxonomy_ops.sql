-- Taxonomy ops: synonyms, rename, merge. (parent_id hierarchy already exists.)
alter table public.taxonomy_terms
  add column if not exists synonyms text[] not null default '{}';

create or replace function public.rename_term(p_id uuid, p_name text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  update public.taxonomy_terms set name = btrim(p_name) where id = p_id;
  if not found then raise exception 'Term not found'; end if;
end $$;
revoke all on function public.rename_term(uuid, text) from public, anon;
grant execute on function public.rename_term(uuid, text) to authenticated;

create or replace function public.set_term_synonyms(p_id uuid, p_syn text[])
returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  update public.taxonomy_terms
    set synonyms = (select coalesce(array_agg(distinct btrim(x)), '{}') from unnest(coalesce(p_syn,'{}')) x where btrim(x) <> '')
    where id = p_id;
  if not found then raise exception 'Term not found'; end if;
end $$;
revoke all on function public.set_term_synonyms(uuid, text[]) from public, anon;
grant execute on function public.set_term_synonyms(uuid, text[]) to authenticated;

-- Merge p_from into p_into: reparent children, fold synonyms + the merged name,
-- then deactivate the merged term.
create or replace function public.merge_term(p_from uuid, p_into uuid)
returns void language plpgsql security definer set search_path='' as $$
declare from_name text;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_from = p_into then raise exception 'Cannot merge a term into itself'; end if;
  select name into from_name from public.taxonomy_terms where id = p_from;
  if from_name is null then raise exception 'Source term not found'; end if;
  update public.taxonomy_terms set parent_id = p_into where parent_id = p_from;
  update public.taxonomy_terms
    set synonyms = (select coalesce(array_agg(distinct s), '{}') from (
      select unnest(synonyms || array[from_name]) s from public.taxonomy_terms where id = p_into
    ) u)
    where id = p_into;
  update public.taxonomy_terms set active = false where id = p_from;
end $$;
revoke all on function public.merge_term(uuid, uuid) from public, anon;
grant execute on function public.merge_term(uuid, uuid) to authenticated;
