-- Migration 120: Backfill payment_state + publication_state from legacy status
-- Maps the conflated 11-value listing_status_enum to the new 5-dimensional states.
-- Idempotent: only backfills where payment_state or publication_state is null.

update listing set
  payment_state = case
    when status = 'draft' then 'unpaid'::payment_state_enum
    when status = 'awaiting_payment' then 'unpaid'::payment_state_enum
    when status = 'payment_processing' then 'pending'::payment_state_enum
    when status = 'pending_review' then 'paid'::payment_state_enum
    when status = 'active' then 'paid'::payment_state_enum
    when status = 'rejected' then 'paid'::payment_state_enum
    when status = 'sold' then 'paid'::payment_state_enum
    when status = 'expired' then 'paid'::payment_state_enum
    when status = 'suspended' then 'paid'::payment_state_enum
    when status = 'corrections_requested' then 'paid'::payment_state_enum
    when status = 'paused' then 'paid'::payment_state_enum
    else 'unpaid'::payment_state_enum
  end,
  publication_state = case
    when status = 'draft' then 'draft'::publication_state_enum
    when status = 'awaiting_payment' then 'unpublished'::publication_state_enum
    when status = 'payment_processing' then 'unpublished'::publication_state_enum
    when status = 'pending_review' then 'unpublished'::publication_state_enum
    when status = 'active' then 'published'::publication_state_enum
    when status = 'rejected' then 'unpublished'::publication_state_enum
    when status = 'sold' then 'expired'::publication_state_enum
    when status = 'expired' then 'expired'::publication_state_enum
    when status = 'suspended' then 'unpublished'::publication_state_enum
    when status = 'corrections_requested' then 'unpublished'::publication_state_enum
    when status = 'paused' then 'paused'::publication_state_enum
    else 'draft'::publication_state_enum
  end
where payment_state is null or publication_state is null;