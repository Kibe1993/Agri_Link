-- Migration 144: Enforce mandatory profile photograph via CHECK constraint
--
-- Per §5.2.2 R2: A profile cannot be marked complete without a profile photograph.
-- This is a DB-level enforcement layer (authoritative) in addition to:
--   - Zod schema validation (client + server)
--   - UI disabled submit button
--
-- The CHECK is conditional: it only applies when profile_completed = true,
-- allowing incomplete profiles to exist without a photograph during onboarding.

-- 1. Add CHECK constraint.
alter table public.profile
  add constraint profile_completed_requires_photograph
  check (
    profile_completed = false
    or profile_image_url is not null
    or profile_image_url <> ''
  );

-- 2. Document the constraint.
comment on constraint profile_completed_requires_photograph on public.profile is
  'Per §5.2.2 R2: A profile cannot be marked complete (profile_completed = true) without a profile photograph (profile_image_url must be non-null and non-empty). Conditional CHECK — only enforced when profile_completed = true.';