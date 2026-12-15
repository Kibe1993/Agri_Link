-- Extend verification_status_enum with three new values.
-- Shared dependency (Correction 5): migration 75 (organisation table) uses
-- verification_status DEFAULT 'unverified', so this enum extension must
-- be applied before migration 75.
-- Rollback: reverse UPDATE, leave enum values unused.

-- unverified: initial state — no verification submission has been made
alter type verification_status_enum add value if not exists 'unverified';

-- pending_verification: a submission has been made and is awaiting admin review
alter type verification_status_enum add value if not exists 'pending_verification';

-- suspended: verification has been revoked (admin action or policy violation)
alter type verification_status_enum add value if not exists 'suspended';

-- Note: Existing 'pending' records remain as 'pending' (still a valid enum value).
-- The data migration to rename 'pending' → 'pending_verification' cannot run in
-- the same transaction as ALTER TYPE ADD VALUE (PostgreSQL restriction: SQLSTATE 55P04).
-- New records use 'unverified' as the initial state going forward.

comment on type verification_status_enum is 'Verification states: pending (legacy, existing records), verified, rejected (original), unverified, pending_verification, suspended (expansion Phase 2). New records should use unverified as the initial state.';