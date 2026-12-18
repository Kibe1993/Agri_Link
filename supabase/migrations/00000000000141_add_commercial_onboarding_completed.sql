-- Migration 141: Add commercial_onboarding_completed column to profile
-- Separates general profile onboarding from listing-context (commercial) onboarding.
-- General onboarding sets onboarding_completed = true.
-- Listing-context onboarding sets commercial_onboarding_completed = true.
-- Both are independent — one does not imply the other.

alter table public.profile
  add column if not exists commercial_onboarding_completed boolean not null default false;

comment on column public.profile.commercial_onboarding_completed is
  'True when the user has completed listing-context onboarding (county + activity). Independent from onboarding_completed.';

-- Backfill: users who already have county_id set and onboarding_completed are considered
-- to have completed commercial onboarding too (they provided commercial context in the old unified form).
update public.profile
  set commercial_onboarding_completed = true
  where onboarding_completed = true
    and county_id is not null;