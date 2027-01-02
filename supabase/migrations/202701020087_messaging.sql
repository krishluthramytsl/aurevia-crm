-- Item 157: messaging depth. messages, message_templates, notifications exist.
-- Add message_threads (+ messages.thread_id, auto-assigned), message_attachments,
-- and notification_prefs. outreach_sequences stays deferred (drip automation /
-- cron).

-- Conversation threads: one per (candidate, job_order). NULL job_order is a
-- single general thread per candidate (nulls not distinct).
create table if not exists public.message_threads (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null references public.profiles(id) on delete cascade,
  job_order_id uuid references public.job_orders(id) on delete set null,
  subject text check (subject is null or length(subject) <= 200),
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique nulls not distinct (candidate_id, job_order_id)
);

alter table public.messages add column if not exists thread_id uuid references public.message_threads(id) on delete set null;

-- Get-or-create the thread for each message and bump its last_message_at.
create or replace function public.assign_message_thread()
returns trigger language plpgsql security definer set search_path to '' as $fn$
declare tid uuid;
begin
  select id into tid from public.message_threads
    where candidate_id = new.candidate_id and job_order_id is not distinct from new.job_order_id;
  if tid is null then
    insert into public.message_threads (candidate_id, job_order_id, last_message_at)
      values (new.candidate_id, new.job_order_id, coalesce(new.created_at, now()))
      returning id into tid;
  else
    update public.message_threads set last_message_at = coalesce(new.created_at, now()) where id = tid;
  end if;
  new.thread_id := tid;
  return new;
end; $fn$;

drop trigger if exists messages_thread on public.messages;
create trigger messages_thread before insert on public.messages
  for each row execute function public.assign_message_thread();

-- Backfill existing messages.
insert into public.message_threads (candidate_id, job_order_id, last_message_at)
  select candidate_id, job_order_id, max(created_at) from public.messages
  group by candidate_id, job_order_id
  on conflict (candidate_id, job_order_id) do nothing;
update public.messages m set thread_id = t.id
  from public.message_threads t
  where t.candidate_id = m.candidate_id and t.job_order_id is not distinct from m.job_order_id
    and m.thread_id is null;

-- Attachments on a message.
create table if not exists public.message_attachments (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages(id) on delete cascade,
  label text not null check (length(trim(label)) between 1 and 200),
  url text not null check (length(url) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists message_attachments_message_idx on public.message_attachments (message_id);

-- Per-profile notification preferences.
create table if not exists public.notification_prefs (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  email_enabled boolean not null default true,
  in_app_enabled boolean not null default true,
  job_alerts boolean not null default true,
  application_updates boolean not null default true,
  message_alerts boolean not null default true,
  updated_at timestamptz not null default now()
);

-- RLS.
alter table public.message_threads enable row level security;
grant select on public.message_threads to authenticated;
create policy message_threads_read on public.message_threads for select to authenticated
  using (candidate_id = auth.uid() or coalesce(app_private.current_role() in ('admin','super_admin'), false));

alter table public.message_attachments enable row level security;
grant select, insert, delete on public.message_attachments to authenticated;
create policy message_attachments_read on public.message_attachments for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id
    and (m.candidate_id = auth.uid() or coalesce(app_private.current_role() in ('admin','super_admin'), false))));
create policy message_attachments_write on public.message_attachments for insert to authenticated
  with check (exists (select 1 from public.messages m where m.id = message_id
    and (m.candidate_id = auth.uid() or coalesce(app_private.current_role() in ('admin','super_admin'), false))));
create policy message_attachments_del on public.message_attachments for delete to authenticated
  using (coalesce(app_private.current_role() in ('admin','super_admin'), false));

alter table public.notification_prefs enable row level security;
grant select, insert, update, delete on public.notification_prefs to authenticated;
create policy notification_prefs_own on public.notification_prefs for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy notification_prefs_staff_read on public.notification_prefs for select to authenticated
  using (coalesce(app_private.current_role() in ('admin','super_admin'), false));
