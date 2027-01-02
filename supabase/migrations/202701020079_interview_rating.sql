-- Item 55: candidate rates their interview experience.
alter table public.interviews
  add column if not exists exp_rating int check (exp_rating is null or exp_rating between 1 and 5),
  add column if not exists exp_comment text check (exp_comment is null or length(exp_comment) <= 2000);

-- Candidate rates their own interview (typically after it is completed).
create or replace function public.rate_interview(p_id uuid, p_rating int, p_comment text)
returns void language plpgsql security definer set search_path to '' as $function$
declare v_owner uuid;
begin
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Invalid rating'; end if;
  select candidate_id into v_owner from public.interviews where id = p_id;
  if v_owner is null then raise exception 'Interview not found'; end if;
  if v_owner is distinct from auth.uid() then raise exception 'Not your interview' using errcode='42501'; end if;
  update public.interviews set exp_rating = p_rating, exp_comment = nullif(btrim(p_comment), '') where id = p_id;
end; $function$;
revoke all on function public.rate_interview(uuid, int, text) from public, anon;
grant execute on function public.rate_interview(uuid, int, text) to authenticated;
