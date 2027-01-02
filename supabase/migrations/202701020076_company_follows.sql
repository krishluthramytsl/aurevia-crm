-- Item 87: follow a company page.
create table if not exists public.company_follows (
  profile_id uuid not null references public.profiles(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, client_id)
);
alter table public.company_follows enable row level security;
revoke all on public.company_follows from anon, authenticated;
grant select on public.company_follows to authenticated;
-- A signed-in user reads and manages only their own follows; staff read all.
drop policy if exists follows_own on public.company_follows;
create policy follows_own on public.company_follows for select to authenticated
  using (profile_id = (select auth.uid())
    or coalesce((select app_private.current_role()) in ('admin','super_admin'), false));

-- Toggle my follow on a company.
create or replace function public.toggle_company_follow(p_client uuid)
returns boolean language plpgsql security definer set search_path to '' as $function$
declare v_now boolean;
begin
  if auth.uid() is null then raise exception 'Sign in required' using errcode='42501'; end if;
  if exists (select 1 from public.company_follows where profile_id = auth.uid() and client_id = p_client) then
    delete from public.company_follows where profile_id = auth.uid() and client_id = p_client;
    v_now := false;
  else
    insert into public.company_follows (profile_id, client_id) values (auth.uid(), p_client);
    v_now := true;
  end if;
  return v_now;  -- true = now following
end;
$function$;
revoke all on function public.toggle_company_follow(uuid) from public, anon;
grant execute on function public.toggle_company_follow(uuid) to authenticated;

-- Public follower count for a company.
create or replace function public.company_follower_count(p_client uuid)
returns bigint language sql security definer set search_path to '' as $function$
  select count(*) from public.company_follows where client_id = p_client;
$function$;
grant execute on function public.company_follower_count(uuid) to anon, authenticated;
