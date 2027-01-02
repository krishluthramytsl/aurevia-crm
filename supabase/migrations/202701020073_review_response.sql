-- Item 89: company response to reviews + anonymous verified candidate reviews.

alter table public.company_reviews
  add column if not exists response text check (response is null or length(response) <= 2000),
  add column if not exists responded_at timestamptz,
  add column if not exists verified boolean not null default false;

-- Staff posts or clears the company's public response to a review.
create or replace function public.set_review_response(p_id uuid, p_text text)
returns void language plpgsql security definer set search_path='' as $$
begin
  if coalesce(app_private.current_role() in ('admin','super_admin'), false) is false then
    raise exception 'Access denied' using errcode='42501';
  end if;
  update public.company_reviews
    set response = nullif(btrim(p_text), ''),
        responded_at = case when nullif(btrim(p_text),'') is null then null else now() end
    where id = p_id;
  if not found then raise exception 'Review not found'; end if;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_review.responded', p_id);
end $$;
revoke all on function public.set_review_response(uuid, text) from public, anon;
grant execute on function public.set_review_response(uuid, text) to authenticated;

-- A verified employee (candidate placed at the client) submits an anonymous
-- review. Verified against placement history by the profile's email. Starts
-- pending so staff still moderates before it shows publicly.
create or replace function public.submit_company_review(p_client uuid, p_rating int, p_title text, p_body text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v_email text; v_ok boolean; v_id uuid;
begin
  if app_private.current_role() <> 'user' then raise exception 'Candidates only'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Invalid rating'; end if;
  select lower(email) into v_email from auth.users where id = auth.uid();
  if v_email is null then raise exception 'No account email on file'; end if;
  select exists(
    select 1 from public.placements p
    join public.candidates c on c.id = p.candidate_id
    where p.client_id = p_client and lower(c.email) = v_email
  ) into v_ok;
  if not v_ok then raise exception 'Only verified employees (placed at this company) can review'; end if;
  insert into public.company_reviews (client_id, author_name, rating, title, body, verified, created_by)
    values (p_client, 'Verified employee', p_rating, nullif(btrim(p_title),''), nullif(btrim(p_body),''), true, auth.uid())
    returning id into v_id;
  insert into public.audit_events (actor, action, record_id) values (auth.uid(), 'company_review.submitted', v_id);
  return v_id;
end $$;
revoke all on function public.submit_company_review(uuid, int, text, text) from public, anon;
grant execute on function public.submit_company_review(uuid, int, text, text) to authenticated;

-- Re-grant column-level select so anon can read the new public review fields.
grant select (id, client_id, author_name, rating, title, body, status, created_at, response, responded_at, verified) on public.company_reviews to anon;
