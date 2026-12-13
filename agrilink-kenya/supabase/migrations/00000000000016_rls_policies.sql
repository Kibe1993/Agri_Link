-- Add missing RLS policies and fix audit_log SELECT.
--
-- This migration addresses findings F1.2–F1.4:
--   * Payment table missing INSERT and UPDATE policies (authenticated client
--     could not create or update payment rows through RLS).
--   * Notification table missing DELETE policy.
--   * listing_credit missing UPDATE policy (consumeCredit could not decrement).
--   * credit_transaction missing INSERT policy (consumeCredit could not record).
--   * audit_log SELECT used using(true) — any authenticated user could read
--     all audit logs. Fixed to using(false) so only service-role can read.
--   * contact_event and listing_view missing buyer read policies (buyers could
--     not read their own contact events / listing views).

-- Payment: owner can insert and update their own payment rows.
create policy "user insert own payments"
  on payment for insert
  to authenticated
  with check (profile_id = current_profile_id());

create policy "user update own payments"
  on payment for update
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());

-- Notification: owner can delete their own notifications.
create policy "profile delete own notifications"
  on public.notification for delete
  to authenticated
  using (
    profile_id in (
      select id from public.profile where clerk_user_id = auth.jwt() ->> 'sub'
    )
  );

-- listing_credit: owner can update their own credit rows (decrement credits).
create policy "user update own credits"
  on listing_credit for update
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());

-- credit_transaction: owner can insert transactions for their own credits.
create policy "user insert own credit transactions"
  on credit_transaction for insert
  to authenticated
  with check (
    exists (
      select 1 from listing_credit
      where listing_credit.id = credit_transaction.credit_id
        and listing_credit.profile_id = current_profile_id()
    )
  );

-- audit_log: fix SELECT from using(true) to using(false).
-- Only the service-role client (which bypasses RLS) can read audit logs.
-- Admin access is enforced server-side in admin.service.ts via session.role check.
drop policy if exists "admin read audit log" on audit_log;

create policy "service role only read audit log"
  on audit_log for select
  using (false);

-- contact_event: buyers can read their own contact events (in addition to
-- listing owners who already have read access via "owner read contact events").
create policy "buyer read own contact events"
  on contact_event for select
  to authenticated
  using (buyer_profile_id = current_profile_id());

-- listing_view: buyers can read their own listing views (in addition to
-- listing owners who already have read access via "owner read listing views").
create policy "buyer read own listing views"
  on listing_view for select
  to authenticated
  using (viewer_profile_id = current_profile_id());