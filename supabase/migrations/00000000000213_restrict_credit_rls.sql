-- Migration 213: Restrict RLS on credit/payment/transaction tables
-- Fixes: V1 (listing_credit UPDATE), V3 (payment INSERT/UPDATE), D2 (credit_transaction INSERT)
-- Users can only READ their own credit/payment/transaction records.
-- All writes go through service-role RPCs (fulfil_payment, authorise_publication, etc.).

-- V1: Remove UPDATE policy on listing_credit for authenticated users.
-- Only service-role (which bypasses RLS) can update credit balances.
drop policy if exists "user update own credits" on listing_credit;

-- V3: Remove INSERT and UPDATE policies on payment for authenticated users.
-- Only service-role can create/update payment records (Daraja callback, initiatePayment).
drop policy if exists "user insert own payments" on payment;
drop policy if exists "user update own payments" on payment;

-- D2: Remove INSERT policy on credit_transaction for authenticated users.
-- Only service-role can insert transaction records (fulfil_payment, authorise_publication, refund).
drop policy if exists "user insert own credit transactions" on credit_transaction;

-- Verify: users can still SELECT their own records (policies retained from migration 08/16).
-- listing_credit SELECT: "user read own credits" (migration 08)
-- payment SELECT: "user read own payments" (migration 08)
-- credit_transaction SELECT: "user read own credit transactions" (migration 08)

-- Notify PostgREST to reload schema.
notify pgrst, 'reload schema';