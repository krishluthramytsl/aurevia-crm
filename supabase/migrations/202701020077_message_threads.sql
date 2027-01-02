-- Item 101: per-job message threads + staff reply templates.

-- A message can be linked to a job order, forming a per-job thread inside a
-- candidate conversation (and tying the message to that application).
alter table public.messages
  add column if not exists job_order_id uuid references public.job_orders(id) on delete set null;
create index if not exists messages_candidate_job_idx on public.messages (candidate_id, job_order_id);

-- Staff-managed canned reply templates.
create table if not exists public.message_templates (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(btrim(title)) between 1 and 160),
  body text not null check (length(btrim(body)) between 1 and 4000),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.message_templates enable row level security;
revoke all on public.message_templates from anon, authenticated;
grant select, insert, delete on public.message_templates to authenticated;
drop policy if exists templates_staff_select on public.message_templates;
create policy templates_staff_select on public.message_templates for select to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));
drop policy if exists templates_staff_insert on public.message_templates;
create policy templates_staff_insert on public.message_templates for insert to authenticated
  with check (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));
drop policy if exists templates_staff_delete on public.message_templates;
create policy templates_staff_delete on public.message_templates for delete to authenticated
  using (coalesce((select app_private.current_role()) in ('admin','super_admin'), false));
