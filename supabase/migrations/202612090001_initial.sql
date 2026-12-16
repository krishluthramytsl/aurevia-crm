create type public.account_role as enum ('super_admin', 'admin', 'user');
create type public.lead_status as enum ('new', 'contacted', 'qualified', 'closed');

create table public.profiles (
 id uuid primary key references auth.users on delete cascade,
 role public.account_role not null default 'user',
 active boolean not null default true
);
create table public.services (
 slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=70),
 title text not null check (length(title) between 1 and 120),
 summary text not null check (length(summary) between 1 and 300),
 description text not null check (length(description) between 1 and 5000),
 published boolean not null default false
);
create table public.leads (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(name) between 1 and 120),
 email text not null check (length(email) between 3 and 254),
 message text not null check (length(message) between 1 and 2000),
 service text references public.services,
 source text not null default 'website',
 status public.lead_status not null default 'new',
 assigned_to uuid references public.profiles on delete set null,
 created_at timestamptz not null default now()
);
create table public.enrollments (
 id uuid primary key default gen_random_uuid(),
 lead_id uuid unique references public.leads,
 candidate_id uuid not null references public.profiles,
 assigned_to uuid references public.profiles on delete set null,
 title text not null check (length(title) between 1 and 120),
 status text not null default 'onboarding' check (status in ('onboarding','active','completed','closed')),
 next_action text check (length(next_action)<=1000),
 created_at timestamptz not null default now()
);
create table public.audit_events (
 id bigint generated always as identity primary key,
 actor uuid references public.profiles on delete set null,
 action text not null,
 record_id uuid not null,
 created_at timestamptz not null default now()
);

create index leads_queue_idx on public.leads (assigned_to, created_at desc, id);
create index leads_email_idx on public.leads (email, created_at desc);
create index enrollments_candidate_idx on public.enrollments (candidate_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.leads enable row level security;
alter table public.enrollments enable row level security;
alter table public.audit_events enable row level security;

revoke all on public.profiles, public.services, public.leads, public.enrollments, public.audit_events from anon, authenticated;
grant select on public.services to anon;
grant select,insert,update on public.services to authenticated;
grant select on public.profiles, public.leads, public.enrollments, public.audit_events to authenticated;

create schema if not exists app_private;
revoke all on schema app_private from public;
grant usage on schema app_private to authenticated;

create function app_private.current_role()
returns public.account_role language sql stable security definer set search_path = ''
as $$
 select role from public.profiles where id = auth.uid() and active;
$$;
revoke all on function app_private.current_role() from public;
grant execute on function app_private.current_role() to authenticated;

create function app_private.create_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
 insert into public.profiles(id) values(new.id);
 return new;
end;
$$;
revoke all on function app_private.create_profile() from public;
create trigger create_meridian_profile after insert on auth.users for each row execute function app_private.create_profile();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

create policy own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy public_catalog on public.services for select to anon,authenticated using (published);
create policy manage_catalog on public.services for all to authenticated using ((select app_private.current_role())='super_admin') with check ((select app_private.current_role())='super_admin');
create policy staff_leads on public.leads for select to authenticated using (
 (select app_private.current_role())='super_admin'
 or ((select app_private.current_role())='admin' and (assigned_to is null or assigned_to=(select auth.uid())))
);
create policy scoped_enrollments on public.enrollments for select to authenticated using (
 (select app_private.current_role())='super_admin'
 or ((select app_private.current_role())='admin' and assigned_to=(select auth.uid()))
 or ((select app_private.current_role())='user' and candidate_id=(select auth.uid()))
);
create policy super_admin_audit on public.audit_events for select to authenticated using ((select app_private.current_role())='super_admin');

create function public.submit_inquiry(p_name text,p_email text,p_message text,p_service text)
returns void language plpgsql security invoker set search_path = ''
as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(lower(p_email),0));
 if (select count(*) from public.leads where email=lower(p_email) and created_at>now()-interval '1 hour')>=3 then
   raise exception 'Inquiry limit reached';
 end if;
 if p_service is not null and not exists(select 1 from public.services where slug=p_service and published) then
   raise exception 'Service unavailable';
 end if;
 insert into public.leads (name,email,message,service) values(p_name,lower(p_email),p_message,p_service);
end;
$$;
revoke all on function public.submit_inquiry(text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_inquiry(text,text,text,text) to service_role;
grant select on public.leads, public.services to service_role;
grant insert on public.leads to service_role;

create function public.claim_lead(p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
 if coalesce(app_private.current_role() in ('admin','super_admin'),false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 update public.leads set assigned_to=auth.uid() where id=p_id and assigned_to is null and status<>'closed';
 if not found then raise exception 'Lead unavailable'; end if;
 insert into public.audit_events(actor,action,record_id) values(auth.uid(),'lead.claimed',p_id);
end;
$$;
revoke all on function public.claim_lead(uuid) from public,anon;
grant execute on function public.claim_lead(uuid) to authenticated;

create function public.update_lead_status(p_id uuid,p_status public.lead_status)
returns void language plpgsql security definer set search_path = ''
as $$
declare staff_role public.account_role := app_private.current_role();
begin
 if coalesce(staff_role in ('admin','super_admin'),false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 update public.leads set status=p_status where id=p_id and
 (staff_role='super_admin' or assigned_to=auth.uid()) and
 (status=p_status or (status='new' and p_status in ('contacted','closed')) or
 (status='contacted' and p_status in ('qualified','closed')) or (status='qualified' and p_status='closed'));
 if not found then raise exception 'Invalid transition or lead unavailable'; end if;
 insert into public.audit_events(actor,action,record_id) values(auth.uid(),'lead.status.'||p_status,p_id);
end;
$$;
revoke all on function public.update_lead_status(uuid,public.lead_status) from public,anon;
grant execute on function public.update_lead_status(uuid,public.lead_status) to authenticated;

create function public.enroll_lead(p_id uuid)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
 staff_role public.account_role := app_private.current_role();
 lead public.leads%rowtype;
 candidate uuid;
 enrollment uuid;
 service_title text;
begin
 if coalesce(staff_role in ('admin','super_admin'),false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 select * into lead from public.leads where id=p_id and
   (staff_role='super_admin' or assigned_to=auth.uid()) for update;
 if not found or lead.status<>'qualified' then raise exception 'Lead is not eligible'; end if;
 select id into enrollment from public.enrollments where lead_id=p_id;
 if found then return enrollment; end if;
 select p.id into candidate from auth.users u join public.profiles p on p.id=u.id
 where lower(u.email)=lead.email and u.email_confirmed_at is not null and p.active and p.role='user';
 if not found then raise exception 'Candidate account is unavailable'; end if;
 select title into service_title from public.services where slug=lead.service;
 if not found then raise exception 'Select a service first'; end if;
 insert into public.enrollments(lead_id,candidate_id,assigned_to,title,next_action)
 values(p_id,candidate,coalesce(lead.assigned_to,auth.uid()),service_title,'Contact your advisor to confirm onboarding.')
 returning id into enrollment;
 insert into public.audit_events(actor,action,record_id) values(auth.uid(),'enrollment.created',enrollment);
 return enrollment;
end;
$$;
revoke all on function public.enroll_lead(uuid) from public,anon;
grant execute on function public.enroll_lead(uuid) to authenticated;

insert into public.services(slug,title,summary,description,published) values
 ('profile-optimization','Profile optimization','Position your résumé and LinkedIn profile around the roles you want.','Discuss your target roles and existing materials, review proposed changes, and approve the final deliverables.',true),
 ('technical-training','Technical training','Build practical skills around your target technology role.','Your advisor reviews your current experience and helps identify a training track, milestones, and practice assignments.',true),
 ('interview-preparation','Interview preparation','Practice technical and behavioral interviews with focused feedback.','Agree on the interview formats to practice, complete mock sessions, and review feedback and action items.',true);
