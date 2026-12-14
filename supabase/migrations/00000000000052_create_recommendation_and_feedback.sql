-- D4-002: recommendation + recommendation_feedback tables
-- §6.4 (recommendation data constraints), §5.7.1 R5 (negative feedback handling)

create type if not exists recommendation_source_enum as enum (
  'search_result',
  'discovery_feed',
  'saved_search_match',
  'related_category'
);

create table if not exists recommendation (
  id uuid primary key default gen_random_uuid(),
  buyer_profile_id uuid not null references profile(id) on delete cascade,
  listing_id uuid not null references listing(id) on delete cascade,
  source recommendation_source_enum not null,
  relevance_score numeric(5,4) not null check (relevance_score >= 0 and relevance_score <= 1),
  explanation text,
  is_dismissed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_recommendation_buyer
  on recommendation(buyer_profile_id, created_at desc);

create index if not exists idx_recommendation_listing
  on recommendation(listing_id);

alter table recommendation enable row level security;

create policy "buyer_read_own_recommendations"
  on recommendation for select
  using (buyer_profile_id = current_profile_id());

create policy "service_role_write_recommendations"
  on recommendation for insert
  with check (true);

create policy "buyer_dismiss_own_recommendation"
  on recommendation for update
  using (buyer_profile_id = current_profile_id())
  with check (buyer_profile_id = current_profile_id());

create type if not exists recommendation_feedback_type_enum as enum (
  'dismissed',
  'not_relevant',
  'useful'
);

create table if not exists recommendation_feedback (
  id uuid primary key default gen_random_uuid(),
  buyer_profile_id uuid not null references profile(id) on delete cascade,
  listing_id uuid not null references listing(id) on delete cascade,
  feedback_type recommendation_feedback_type_enum not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rec_feedback_buyer
  on recommendation_feedback(buyer_profile_id, created_at desc);

create index if not exists idx_rec_feedback_listing
  on recommendation_feedback(buyer_profile_id, listing_id);

alter table recommendation_feedback enable row level security;

create policy "buyer_read_own_feedback"
  on recommendation_feedback for select
  using (buyer_profile_id = current_profile_id());

create policy "buyer_insert_own_feedback"
  on recommendation_feedback for insert
  with check (buyer_profile_id = current_profile_id());