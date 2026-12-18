-- Migration 136: Protect financial and audit history from cascading deletion
-- Fixes: H-06 (payment.profile_id CASCADE), M-10 (listing_status_history.listing_id CASCADE),
--        M-11 (callback_event.payment_id CASCADE).
--
-- What: Changes ON DELETE behavior on 3 foreign keys:
--       - payment.profile_id: CASCADE → RESTRICT (block profile deletion if payments exist)
--       - callback_event.payment_id: CASCADE → RESTRICT (block payment deletion if callbacks exist)
--       - listing_status_history.listing_id: CASCADE → SET NULL (allow listing delete, preserve history)
-- Why:  CASCADE destroyed financial and audit records when a parent was deleted, breaking
--       immutability requirements. RESTRICT blocks deletion; SET NULL preserves the history
--       record with a null parent reference.
-- Affects: 3 FK constraints. Existing data is NOT affected (no orphaned rows expected since
--          current behavior is CASCADE — if any existed, ALTER would fail safely).
-- Downtime: ALTER CONSTRAINT requires AccessExclusive lock — briefly blocks reads on
--           payment, listing_status_history, callback_event. Apply during low-traffic.
-- Rollback: Re-add constraints with ON DELETE CASCADE (from migrations 8/7/18).
-- Verify: delete from profile where id='<with_payments>' → FK violation;
--         delete from listing where id='<with_history>' → success, history preserved with listing_id null.

-- payment.profile_id: CASCADE → RESTRICT
alter table payment
  drop constraint if exists payment_profile_id_fkey,
  add constraint payment_profile_id_fkey
    foreign key (profile_id) references profile(id) on delete restrict;

-- callback_event.payment_id: CASCADE → RESTRICT
alter table callback_event
  drop constraint if exists callback_event_payment_id_fkey,
  add constraint callback_event_payment_id_fkey
    foreign key (payment_id) references payment(id) on delete restrict;

-- listing_status_history.listing_id: CASCADE → SET NULL (allow listing delete, preserve history)
-- First, make listing_id nullable so SET NULL is valid
alter table listing_status_history alter column listing_id drop not null;

alter table listing_status_history
  drop constraint if exists listing_status_history_listing_id_fkey,
  add constraint listing_status_history_listing_id_fkey
    foreign key (listing_id) references listing(id) on delete set null;