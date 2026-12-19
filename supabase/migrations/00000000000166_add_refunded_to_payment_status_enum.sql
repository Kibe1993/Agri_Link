-- Migration 166: Add 'refunded' to payment_status_enum
-- Problem: Migration 159 added a transition validation trigger that references 'refunded'
-- as a valid payment status (successful -> refunded), but 'refunded' was never added
-- to payment_status_enum. PostgreSQL tries to cast the literal 'refunded' to
-- payment_status_enum at function compile time, causing:
--   ERROR: invalid input value for enum payment_status_enum: "refunded"
-- This breaks ALL payment inserts, including listing publication.
-- Fix: ALTER the enum to add 'refunded' before 'reversed' (keeping logical order).
-- Reversible: ALTER TYPE payment_status_enum DROP VALUE 'refunded' (PG 12+).

alter type payment_status_enum add value 'refunded' before 'reversed';