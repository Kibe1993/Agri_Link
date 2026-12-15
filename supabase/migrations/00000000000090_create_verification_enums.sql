-- Migration 90: Create verification enums (Correction 6)
-- Design ref: design.md §2.12, §10.1 (Correction 6)
-- EARS ref: P6-R4, P6-R5
--
-- Correction 6: verification_submission_status_enum includes
-- 'corrections_required' and 'resubmitted' for the corrections lifecycle.

create type verification_type_enum as enum (
  'business',
  'professional',
  'institution'
);

create type verification_submission_status_enum as enum (
  'draft',
  'submitted',
  'under_review',
  'approved',
  'rejected',
  'corrections_required',
  'resubmitted',
  'expired'
);

create type verification_review_decision_enum as enum (
  'approved',
  'rejected',
  'corrections_requested'
);