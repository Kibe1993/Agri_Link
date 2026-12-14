-- D7-002: add notification_preferences + geo_entity_id to profile
-- §5.8.1 R7 (notification preference respect), §5.3 (buyer location for nearby feed)

alter table profile
  add column if not exists notification_preferences jsonb
  not null default '{"saved_search_match": true, "email": true}'::jsonb;

alter table profile
  add column if not exists geo_entity_id uuid references geographical_entity(id) on delete set null;

create index if not exists idx_profile_geo_entity
  on profile(geo_entity_id);