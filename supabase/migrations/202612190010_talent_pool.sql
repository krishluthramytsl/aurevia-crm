create table public.talent_pool (
 id uuid primary key default gen_random_uuid(),
 candidate_id uuid not null references public.candidates(id) on delete cascade,
 tag text not null check (length(tag) between 1 and 60),
 note text check (length(note)<=500),
 added_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz default now(), unique(candidate_id,tag)
);
create table public.saved_searches (
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 1 and 100),
 filters jsonb not null default '{}' check(jsonb_typeof(filters)='object' and filters <> '{}'),
 owner uuid not null references public.profiles(id) on delete cascade,
 created_by uuid references public.profiles(id) on delete set null,
 created_at timestamptz default now()
);
alter table public.talent_pool enable row level security;
alter table public.saved_searches enable row level security;
revoke all on public.talent_pool, public.saved_searches from anon, authenticated;
grant select on public.talent_pool, public.saved_searches to authenticated;
create policy pool_staff on public.talent_pool for select to authenticated
 using (app_private.current_role() in ('admin','super_admin'));
create policy searches_owner on public.saved_searches for select to authenticated
 using (owner=auth.uid() and app_private.current_role() in ('admin','super_admin'));

create function public.add_to_pool(p_candidate uuid,p_tag text,p_note text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if (app_private.current_role() in ('admin','super_admin')) is not true then raise exception 'Staff only'; end if;
 insert into public.talent_pool(candidate_id,tag,note,added_by)
 values(p_candidate,lower(trim(p_tag)),nullif(trim(p_note),''),auth.uid()) on conflict do nothing;
end $$;
create function public.remove_from_pool(p_id uuid)
returns void language plpgsql security definer set search_path='' as $$
begin
 if (app_private.current_role() in ('admin','super_admin')) is not true then raise exception 'Staff only'; end if;
 delete from public.talent_pool where id=p_id;
end $$;
create function public.save_search(p_name text,p_filters jsonb)
returns void language plpgsql security definer set search_path='' as $$
begin
 if (app_private.current_role() in ('admin','super_admin')) is not true then raise exception 'Staff only'; end if;
 insert into public.saved_searches(name,filters,owner,created_by) values(trim(p_name),p_filters,auth.uid(),auth.uid());
end $$;
revoke execute on function public.add_to_pool(uuid,text,text), public.remove_from_pool(uuid), public.save_search(text,jsonb) from public,anon;
grant execute on function public.add_to_pool(uuid,text,text), public.remove_from_pool(uuid), public.save_search(text,jsonb) to authenticated;
