-- Migration 121: Create listing_with_derived_status view for backward compatibility
-- Derives the legacy `status` field from the new 5-dimensional state columns.
-- Existing services that read `listing.status` continue working via this view.

create or replace view listing_with_derived_status as
select
  l.*,
  case
    -- draft takes priority
    when l.publication_state = 'draft' then 'draft'::listing_status_enum
    -- payment processing in flight
    when l.payment_state = 'pending' then 'payment_processing'::listing_status_enum
    -- awaiting payment
    when l.payment_state = 'unpaid' and l.publication_state = 'unpublished' and l.commercial_classification then 'awaiting_payment'::listing_status_enum
    -- pending review (paid but not yet moderated)
    when l.moderation_status = 'pending_review' and l.payment_state = 'paid' then 'pending_review'::listing_status_enum
    -- corrections requested
    when l.moderation_status = 'corrections_requested' then 'corrections_requested'::listing_status_enum
    -- rejected
    when l.moderation_status = 'rejected' then 'rejected'::listing_status_enum
    -- suspended
    when l.moderation_status = 'suspended' then 'suspended'::listing_status_enum
    -- published
    when l.publication_state = 'published' then 'active'::listing_status_enum
    -- paused
    when l.publication_state = 'paused' then 'paused'::listing_status_enum
    -- expired (includes sold)
    when l.publication_state = 'expired' then 'expired'::listing_status_enum
    -- fallback
    else 'draft'::listing_status_enum
  end as derived_status
from listing l;

comment on view listing_with_derived_status is
  'Backward compatibility view. Derives legacy listing_status_enum from 5-dimensional state columns. Existing services read derived_status instead of status.';