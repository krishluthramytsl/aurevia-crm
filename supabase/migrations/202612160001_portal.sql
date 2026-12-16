-- Aurevia candidate portal: make tasks and documents candidate-visible, add a
-- candidate<->staff messages table, and a self-service name RPC.
-- Idempotent and re-runnable. Follows the RLS + app_private.current_role() patterns
-- of the earlier migrations.

-- ============================================================
-- Tasks: assign a task to a specific candidate (profile) so they can see it
-- and mark it done. Staff keep full select/insert; add staff + owner update.
-- ============================================================
alter table public.tasks add column if not exists assigned_profile uuid references public.profiles on delete cascade;
create index if not exists tasks_assigned_idx on public.tasks (assigned_profile, status, created_at desc);
grant update on public.tasks to authenticated;

drop policy if exists tasks_own_select on public.tasks;
create policy tasks_own_select on public.tasks for select to authenticated
  using (assigned_profile = (select auth.uid()));
drop policy if exists tasks_own_update on public.tasks;
create policy tasks_own_update on public.tasks for update to authenticated
  using (assigned_profile = (select auth.uid()))
  with check (assigned_profile = (select auth.uid()));
drop policy if exists tasks_staff_update on public.tasks;
create policy tasks_staff_update on public.tasks for update to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Candidate documents: let a candidate own, see and add their own documents.
-- owner_profile is the portal user; candidate_id (staff entity) stays optional.
-- ============================================================
alter table public.candidate_documents add column if not exists owner_profile uuid references public.profiles on delete cascade;
alter table public.candidate_documents alter column candidate_id drop not null;
create index if not exists candidate_documents_owner_idx on public.candidate_documents (owner_profile, created_at desc);

drop policy if exists candidate_documents_own_select on public.candidate_documents;
create policy candidate_documents_own_select on public.candidate_documents for select to authenticated
  using (owner_profile = (select auth.uid()));
drop policy if exists candidate_documents_own_insert on public.candidate_documents;
create policy candidate_documents_own_insert on public.candidate_documents for insert to authenticated
  with check (owner_profile = (select auth.uid()) and uploaded_by = (select auth.uid()));

-- ============================================================
-- Messages: 1:1 thread between a candidate (profile) and staff. Any staff can
-- read/write every thread; a candidate reads/writes only their own.
-- ============================================================
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles on delete cascade,
  sender_id uuid not null references public.profiles on delete cascade default auth.uid(),
  body text not null check (length(body) between 1 and 4000),
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists messages_candidate_idx on public.messages (candidate_id, created_at desc);
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select, insert, update on public.messages to authenticated;
drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages for select to authenticated
  using (candidate_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'),false));
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and (candidate_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  );
drop policy if exists messages_update on public.messages;
create policy messages_update on public.messages for update to authenticated
  using (candidate_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'),false))
  with check (candidate_id = (select auth.uid()) or coalesce((select app_private.current_role()) in ('admin','super_admin'),false));

-- ============================================================
-- Self-service: a signed-in account sets its own display name.
-- ============================================================
create or replace function public.set_my_name(p_name text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode='42501';
  end if;
  if coalesce(length(trim(p_name)),0) > 120 then
    raise exception 'Name too long';
  end if;
  update public.profiles set full_name = nullif(trim(p_name),'') where id = auth.uid();
end;
$$;
revoke all on function public.set_my_name(text) from public, anon;
grant execute on function public.set_my_name(text) to authenticated;

-- ============================================================
-- Staff: list candidate accounts (role 'user') for task assignment / messaging.
-- ============================================================
create or replace function public.staff_list_candidates()
returns table(id uuid, full_name text, email text)
language plpgsql security definer set search_path = ''
as $$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'),false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  return query
    select p.id, p.full_name, u.email::text
    from public.profiles p join auth.users u on u.id = p.id
    where p.role = 'user' and p.active
    order by coalesce(p.full_name, u.email::text);
end;
$$;
revoke all on function public.staff_list_candidates() from public, anon;
grant execute on function public.staff_list_candidates() to authenticated;
