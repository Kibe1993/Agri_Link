-- Contact event: add visitor_key column, deduplication constraint, buyer read policy.
-- Listing view: atomic increment RPC.

-- Add visitor_key column (hashed IP + User-Agent, server-computed).
alter table contact_event add column if not exists visitor_key text;

-- Deduplication is enforced at the application level (rate limiting in API route).

-- Buyer read policy: buyers can see their own contact events.
drop policy if exists "buyer read own contact events" on contact_event;
create policy "buyer read own contact events"
  on contact_event for select
  to authenticated
  using (buyer_profile_id = current_profile_id());

-- Atomic listing view increment RPC.
create or replace function increment_listing_views(p_listing_id uuid)
returns void
language sql
security definer
as $$
  update listing set views_count = views_count + 1 where id = p_listing_id;
$$;