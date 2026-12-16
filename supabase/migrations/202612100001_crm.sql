-- Aurevia CRM: profile fields, admin user management, metrics, audit, enrollments.

alter table public.profiles add column if not exists full_name text check (length(full_name) <= 120);
alter table public.profiles add column if not exists created_at timestamptz not null default now();

-- Dashboard metrics for staff (admin + super_admin).
create function public.crm_metrics()
returns json language plpgsql security definer set search_path = ''
as $$
declare r public.account_role := app_private.current_role();
begin
 if coalesce(r in ('admin','super_admin'),false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 return json_build_object(
  'leads_total', (select count(*) from public.leads),
  'leads_new', (select count(*) from public.leads where status='new'),
  'leads_contacted', (select count(*) from public.leads where status='contacted'),
  'leads_qualified', (select count(*) from public.leads where status='qualified'),
  'leads_closed', (select count(*) from public.leads where status='closed'),
  'leads_unassigned', (select count(*) from public.leads where assigned_to is null and status<>'closed'),
  'leads_mine', (select count(*) from public.leads where assigned_to=auth.uid()),
  'enrollments_total', (select count(*) from public.enrollments),
  'enrollments_active', (select count(*) from public.enrollments where status in ('onboarding','active')),
  'users_total', (select count(*) from public.profiles),
  'users_active', (select count(*) from public.profiles where active)
 );
end;
$$;
revoke all on function public.crm_metrics() from public,anon;
grant execute on function public.crm_metrics() to authenticated;

-- Super Admin: list every account (email lives in auth.users).
create function public.admin_list_users()
returns table(id uuid, email text, full_name text, role public.account_role, active boolean, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
begin
 if coalesce(app_private.current_role()='super_admin',false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 return query
  select p.id, u.email::text, p.full_name, p.role, p.active, p.created_at
  from public.profiles p join auth.users u on u.id=p.id
  order by p.created_at desc, p.id;
end;
$$;
revoke all on function public.admin_list_users() from public,anon;
grant execute on function public.admin_list_users() to authenticated;

-- Super Admin: change a role. Guards: not self, keep at least one active super_admin.
create function public.admin_set_role(p_id uuid, p_role public.account_role)
returns void language plpgsql security definer set search_path = ''
as $$
begin
 if coalesce(app_private.current_role()='super_admin',false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 if p_id=auth.uid() then raise exception 'You cannot change your own role'; end if;
 if p_role<>'super_admin'
   and (select role from public.profiles where id=p_id)='super_admin'
   and (select count(*) from public.profiles where role='super_admin' and active)<=1 then
   raise exception 'At least one active super admin is required';
 end if;
 update public.profiles set role=p_role where id=p_id;
 if not found then raise exception 'Account not found'; end if;
 insert into public.audit_events(actor,action,record_id) values(auth.uid(),'user.role.'||p_role,p_id);
end;
$$;
revoke all on function public.admin_set_role(uuid,public.account_role) from public,anon;
grant execute on function public.admin_set_role(uuid,public.account_role) to authenticated;

-- Super Admin: activate / deactivate. Guards: not self, keep one active super_admin.
create function public.admin_set_active(p_id uuid, p_active boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
 if coalesce(app_private.current_role()='super_admin',false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 if p_id=auth.uid() then raise exception 'You cannot change your own status'; end if;
 if p_active is false
   and (select role from public.profiles where id=p_id)='super_admin'
   and (select count(*) from public.profiles where role='super_admin' and active)<=1 then
   raise exception 'At least one active super admin is required';
 end if;
 update public.profiles set active=p_active where id=p_id;
 if not found then raise exception 'Account not found'; end if;
 insert into public.audit_events(actor,action,record_id) values(auth.uid(),case when p_active then 'user.activated' else 'user.deactivated' end,p_id);
end;
$$;
revoke all on function public.admin_set_active(uuid,boolean) from public,anon;
grant execute on function public.admin_set_active(uuid,boolean) to authenticated;

-- Staff: update an enrollment's status and next action (super_admin any; admin only own).
create function public.update_enrollment(p_id uuid, p_status text, p_next_action text)
returns void language plpgsql security definer set search_path = ''
as $$
declare r public.account_role := app_private.current_role();
begin
 if coalesce(r in ('admin','super_admin'),false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 if p_status not in ('onboarding','active','completed','closed') then
   raise exception 'Invalid status';
 end if;
 update public.enrollments
  set status=p_status, next_action=nullif(p_next_action,'')
  where id=p_id and (r='super_admin' or assigned_to=auth.uid());
 if not found then raise exception 'Enrollment unavailable'; end if;
 insert into public.audit_events(actor,action,record_id) values(auth.uid(),'enrollment.'||p_status,p_id);
end;
$$;
revoke all on function public.update_enrollment(uuid,text,text) from public,anon;
grant execute on function public.update_enrollment(uuid,text,text) to authenticated;

-- Super Admin: paginated audit log with actor email.
create function public.admin_audit(p_limit int, p_offset int)
returns table(id bigint, actor_email text, action text, record_id uuid, created_at timestamptz)
language plpgsql security definer set search_path = ''
as $$
begin
 if coalesce(app_private.current_role()='super_admin',false) is false then
   raise exception 'Access denied' using errcode='42501';
 end if;
 return query
  select e.id, u.email::text, e.action, e.record_id, e.created_at
  from public.audit_events e left join auth.users u on u.id=e.actor
  order by e.id desc
  limit greatest(1,least(coalesce(p_limit,25),100)) offset greatest(0,coalesce(p_offset,0));
end;
$$;
revoke all on function public.admin_audit(int,int) from public,anon;
grant execute on function public.admin_audit(int,int) to authenticated;
