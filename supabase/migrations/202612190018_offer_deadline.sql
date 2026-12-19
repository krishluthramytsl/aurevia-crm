-- Offer deadlines are inclusive dates in UTC, matching the portal.
create function app_private.check_offer_deadline() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.status='sent' and new.status in ('accepted','declined')
    and old.expires_at < (statement_timestamp() at time zone 'UTC')::date then
    raise exception 'Offer expired';
  end if;
  return new;
end $$;
create trigger offer_deadline before update of status on public.offers
  for each row execute function app_private.check_offer_deadline();
