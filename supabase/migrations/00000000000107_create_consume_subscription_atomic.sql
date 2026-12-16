-- Fix RF-2: Create atomic subscription consumption RPC.
--
-- Root cause: consumeSubscriptionListing() in subscription.service.ts performed
-- a read-then-write (SELECT remaining_listings, then UPDATE remaining_listings = n - 1).
-- Two concurrent requests could both read remaining_listings = 1, then both write 0,
-- double-consuming a single remaining listing.
--
-- Fix: Create a SECURITY DEFINER RPC that performs an atomic conditional decrement.
-- The UPDATE statement acquires a row lock, and the WHERE clause ensures
-- remaining_listings > 0. If two concurrent requests try to consume the same
-- subscription, one succeeds and the other gets 0 rows updated.
--
-- The RPC is NOT granted to anon/authenticated — it is called server-side
-- via getSupabaseServiceRole() only.

create or replace function consume_subscription_listing_atomic(
  p_subscription_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count int;
begin
  update subscription
  set remaining_listings = remaining_listings - 1
  where id = p_subscription_id
    and remaining_listings > 0
    and status = 'active'
    and expires_at > now();

  get diagnostics v_count = row_count;
  return v_count > 0;
end;
$$;

-- No grant — only called via service role (bypasses grants).