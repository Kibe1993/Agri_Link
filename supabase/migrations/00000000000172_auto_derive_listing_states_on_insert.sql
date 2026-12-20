-- Migration 172: Auto-derive publication_state + payment_state from status on INSERT
-- Fixes: createDraft sets status='draft' but not publication_state/payment_state,
-- leaving them NULL. The dashboard counts by publication_state, so drafts show 0.
-- This trigger derives both columns from status when they are NULL on insert,
-- and backfills any existing NULL rows.

-- 1. Backfill existing rows where publication_state or payment_state is NULL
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
where publication_state is null or payment_state is null;

-- 2. Create function to derive states from status on insert
create or replace function derive_listing_states_from_status()
returns trigger
language plpgsql
as $$
begin
  if new.publication_state is null then
    new.publication_state := case
      when new.status = 'draft' then 'draft'::publication_state_enum
      when new.status = 'awaiting_payment' then 'unpublished'::publication_state_enum
      when new.status = 'payment_processing' then 'unpublished'::publication_state_enum
      when new.status = 'pending_review' then 'unpublished'::publication_state_enum
      when new.status = 'active' then 'published'::publication_state_enum
      when new.status = 'rejected' then 'unpublished'::publication_state_enum
      when new.status = 'sold' then 'expired'::publication_state_enum
      when new.status = 'expired' then 'expired'::publication_state_enum
      when new.status = 'suspended' then 'unpublished'::publication_state_enum
      when new.status = 'corrections_requested' then 'unpublished'::publication_state_enum
      when new.status = 'paused' then 'paused'::publication_state_enum
      else 'draft'::publication_state_enum
    end;
  end if;

  if new.payment_state is null then
    new.payment_state := case
      when new.status = 'draft' then 'unpaid'::payment_state_enum
      when new.status = 'awaiting_payment' then 'unpaid'::payment_state_enum
      when new.status = 'payment_processing' then 'pending'::payment_state_enum
      when new.status = 'pending_review' then 'paid'::payment_state_enum
      when new.status = 'active' then 'paid'::payment_state_enum
      when new.status = 'rejected' then 'paid'::payment_state_enum
      when new.status = 'sold' then 'paid'::payment_state_enum
      when new.status = 'expired' then 'paid'::payment_state_enum
      when new.status = 'suspended' then 'paid'::payment_state_enum
      when new.status = 'corrections_requested' then 'paid'::payment_state_enum
      when new.status = 'paused' then 'paid'::payment_state_enum
      else 'unpaid'::payment_state_enum
    end;
  end if;

  return new;
end;
$$;

-- 3. Create the BEFORE INSERT trigger
drop trigger if exists trg_derive_listing_states_on_insert on listing;
create trigger trg_derive_listing_states_on_insert
  before insert on listing
  for each row
  execute function derive_listing_states_from_status();

comment on trigger trg_derive_listing_states_on_insert on listing is
  'Auto-derives publication_state and payment_state from the legacy status column when they are NULL on insert. Ensures all listings have valid state columns regardless of which code path created them.';