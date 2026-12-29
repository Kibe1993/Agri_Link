-- Auto-approve all existing service offerings and institutional offerings.
-- Per business rule: "No admin approvals. Paying the token is sufficient."
-- All offerings stuck in pending_review are approved and made active.

update service_offering
set status = 'active',
    moderation_status = 'approved',
    published_at = coalesce(published_at, now())
where moderation_status = 'pending_review'
  and status in ('draft', 'pending_review');

update institutional_offering
set status = 'active',
    moderation_status = 'approved',
    published_at = coalesce(published_at, now())
where moderation_status = 'pending_review'
  and status in ('draft', 'pending_review');

-- Also approve any listings stuck in pending_review (they should have been
-- auto-approved by authorise_publication, but fix any orphans).
update listing
set moderation_status = 'approved'
where moderation_status = 'pending_review'
  and status = 'active';

notify pgrst, 'reload schema';