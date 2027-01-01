-- Migration 214: Fix admin_bypass_audit check constraint
-- Fixes: D4 — constraint rejects 'publication_exemption' which authorise_publication inserts.
-- The RPC (migration 178, line 282) inserts 'publication_exemption' but the constraint
-- (migration 150) only allows 'credit_bypass', 'publication_bypass', 'credit_and_publication_bypass'.
-- This causes the entire publication transaction to abort when admin bypass is used.

-- Drop the old constraint and add the corrected one.
alter table admin_bypass_audit
  drop constraint if exists admin_bypass_type_check;

alter table admin_bypass_audit
  add constraint admin_bypass_type_check
  check (bypass_type in (
    'credit_bypass',
    'publication_bypass',
    'credit_and_publication_bypass',
    'publication_exemption',
    'subscription_and_publication_bypass'
  ));

-- The last two values are used by authorise_publication (migration 178)
-- and the legacy consume_subscription_and_publish wrapper (migration 156).