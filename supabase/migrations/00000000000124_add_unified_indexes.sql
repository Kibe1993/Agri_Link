-- Migration 124: Add unified indexes
-- Performance indexes for profile username lookup, listing state queries, bracket rate lookups

-- Unique partial index on profile.usernameGusername (nulls allowed, uniqueness enforced where set)
create unique index if not exists idx_profile_username
  on profile(username) where username is not null;

-- Listing commercial classification + bracket + state indexes
create index if not exists idx_listing_commercial
  on listing(commercial_classification);

create index if not exists idx_listing_bracket
  on listing(commercial_bracket_id);

create index if not exists idx_listing_payment_state
  on listing(payment_state);

create index if not exists idx_listing_entitlement_state
  on listing(entitlement_state);

create index if not exists idx_listing_verification_state
  on listing(verification_state);

create index if not exists idx_listing_publication_state
  on listing(publication_state);

create index if not exists idx_listing_states
  on listing(payment_state, moderation_status, publication_state);

-- Bracket token rate lookup
create index if not exists idx_bracket_rate_lookup
  on bracket_token_rate(bracket_id, activity) where is_active = true;