-- Shared taxonomy: role families, skills, cities, industries. Used by jobs, search, match.
create table if not exists public.taxonomy_terms (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('role_family','skill','city','industry')),
  name text not null check (length(name) between 1 and 120),
  parent_id uuid references public.taxonomy_terms(id) on delete set null,
  active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (kind, name)
);

alter table public.taxonomy_terms enable row level security;

-- Everyone may read active terms (they drive public filters); staff read all.
drop policy if exists taxonomy_select on public.taxonomy_terms;
create policy taxonomy_select on public.taxonomy_terms for select using (
  active or coalesce((select app_private.current_role()) in ('admin','super_admin'), false)
);

create or replace function public.add_term(p_kind text, p_name text, p_parent uuid)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare v_id uuid;
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_kind not in ('role_family','skill','city','industry') then raise exception 'Invalid kind'; end if;
  insert into public.taxonomy_terms (kind, name, parent_id, created_by)
    values (p_kind, p_name, p_parent, auth.uid())
    on conflict (kind, name) do nothing
    returning id into v_id;
  if v_id is null then raise exception 'Term already exists' using errcode = '23505'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'taxonomy.added', v_id);
  return v_id;
end;
$function$;
grant execute on function public.add_term(text, text, uuid) to authenticated;

create or replace function public.set_term_active(p_id uuid, p_active boolean)
returns void
language plpgsql security definer set search_path to ''
as $function$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  update public.taxonomy_terms set active = coalesce(p_active, true) where id = p_id;
end;
$function$;
grant execute on function public.set_term_active(uuid, boolean) to authenticated;
