-- Business Development / Company Lead Lists: a B2B sales pipeline for the agency.
-- Staff track prospective client companies through sales stages on a kanban board,
-- score them, and attach contact people to each lead.

create table if not exists public.company_leads (
  id uuid primary key default gen_random_uuid(),
  company_name text not null check (length(company_name) between 1 and 200),
  industry text,
  city text,
  company_size text,
  stage text not null default 'new' check (stage in ('new', 'contacted', 'demo', 'trial', 'proposal', 'won', 'lost')),
  score int check (score between 0 and 100),
  source text,
  next_step text,
  notes text,
  owner uuid references public.profiles(id),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.company_leads enable row level security;

drop policy if exists company_leads_staff_select on public.company_leads;
create policy company_leads_staff_select on public.company_leads for select
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));
drop policy if exists company_leads_staff_insert on public.company_leads;
drop policy if exists company_leads_staff_update on public.company_leads;

create table if not exists public.lead_contacts (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.company_leads(id) on delete cascade,
  name text not null check (length(name) between 1 and 200),
  title text,
  email text,
  phone text,
  created_at timestamptz not null default now()
);

alter table public.lead_contacts enable row level security;

drop policy if exists lead_contacts_staff_select on public.lead_contacts;
create policy lead_contacts_staff_select on public.lead_contacts for select
  using (coalesce((select app_private.current_role()) in ('admin', 'super_admin'), false));
drop policy if exists lead_contacts_staff_insert on public.lead_contacts;

-- Staff create a company lead and become its owner. It enters at the 'new' stage.
create or replace function public.create_company_lead(p_company text, p_industry text, p_city text, p_size text, p_source text, p_score int)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_score is not null and (p_score < 0 or p_score > 100) then
    raise exception 'Invalid score';
  end if;
  insert into public.company_leads (company_name, industry, city, company_size, source, score, owner, created_by)
    values (p_company, p_industry, p_city, p_size, p_source, p_score, auth.uid(), auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_lead.created', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.create_company_lead(text, text, text, text, text, int) from public, anon;
grant execute on function public.create_company_lead(text, text, text, text, text, int) to authenticated;

-- Staff move a company lead to another sales stage.
create or replace function public.set_lead_stage(p_id uuid, p_stage text)
returns void
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role();
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  if p_stage not in ('new', 'contacted', 'demo', 'trial', 'proposal', 'won', 'lost') then
    raise exception 'Invalid stage';
  end if;
  update public.company_leads set stage = p_stage where id = p_id;
  if not found then raise exception 'Company lead not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_lead.stage_set', p_id);
end;
$function$;
revoke execute on function public.set_lead_stage(uuid, text) from public, anon;
grant execute on function public.set_lead_stage(uuid, text) to authenticated;

-- Staff attach a contact person to a company lead.
create or replace function public.add_lead_contact(p_lead uuid, p_name text, p_title text, p_email text, p_phone text)
returns uuid
language plpgsql security definer set search_path to ''
as $function$
declare r public.account_role := app_private.current_role(); v_id uuid;
begin
  if coalesce(r in ('admin', 'super_admin'), false) is false then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  insert into public.lead_contacts (lead_id, name, title, email, phone)
    values (p_lead, p_name, p_title, p_email, p_phone)
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_lead.contact_added', v_id);
  return v_id;
end;
$function$;
revoke execute on function public.add_lead_contact(uuid, text, text, text, text) from public, anon;
grant execute on function public.add_lead_contact(uuid, text, text, text, text) to authenticated;

create or replace function public.update_lead_contact(p_id uuid, p_lead uuid, p_name text, p_title text, p_email text, p_phone text)
returns void language plpgsql security definer set search_path to ''
as $function$
begin
  if (app_private.current_role() in ('admin', 'super_admin')) is not true then
    raise exception 'Access denied' using errcode = '42501';
  end if;
  update public.lead_contacts
    set name = trim(p_name), title = p_title, email = p_email, phone = p_phone
    where id = p_id and lead_id = p_lead;
  if not found then raise exception 'Lead contact not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_lead.contact_updated', p_id);
end;
$function$;
revoke execute on function public.update_lead_contact(uuid, uuid, text, text, text, text) from public, anon;
grant execute on function public.update_lead_contact(uuid, uuid, text, text, text, text) to authenticated;

-- Only the audited functions can write these tables.
revoke all on public.company_leads, public.lead_contacts from public, anon, authenticated;
grant select on public.company_leads, public.lead_contacts to authenticated;
