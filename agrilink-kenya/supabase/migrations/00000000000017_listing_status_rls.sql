-- Column-level RLS defense for listing.status and listing.moderation_status.
--
-- Defense-in-depth: even if an authenticated seller bypasses the service layer
-- and calls Supabase directly, the database rejects any attempt to set or change
-- status or moderation_status. Only the service-role client can modify these
-- columns.
--
-- Seller-driven status transitions (pause, reactivate, mark sold) are performed
-- by transitionStatus() in listing.service.ts, which verifies ownership with the
-- authenticated client and then performs the update with the service-role client.
--
-- Payment-driven transitions (→ pending_review, → active) and moderation-driven
-- transitions (→ approved, → rejected) also use the service-role client.

create or replace function enforce_status_not_client_set()
returns trigger
language plpgsql
security definer
as $$
begin
  if auth.role() <> 'service_role' then
    if TG_OP = 'INSERT' then
      if new.status <> 'draft' then
        raise exception 'Only the service role can set listing status on insert (got %)', new.status;
      end if;
      if new.moderation_status <> 'pending_review' then
        raise exception 'Only the service role can set moderation_status on insert (got %)', new.moderation_status;
      end if;
    elsif TG_OP = 'UPDATE' then
      if new.status is distinct from old.status then
        raise exception 'Only the service role can change listing status (from % to %)', old.status, new.status;
      end if;
      if new.moderation_status is distinct from old.moderation_status then
        raise exception 'Only the service role can change moderation_status (from % to %)', old.moderation_status, new.moderation_status;
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger trg_enforce_status_not_client_set
  before insert or update on listing
  for each row execute function enforce_status_not_client_set();