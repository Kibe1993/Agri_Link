-- Migration 110: Add unified profile columns
-- username: URL-safe identifier for /profile/[username] routing
-- profile_description: optional public bio (max 2000 chars enforced at app layer)
-- account_preferences: JSONB for user preferences (notifications, display, etc.)

alter table profile
  add column if not exists username text,
  add column if not exists profile_description text,
  add column if not exists account_preferences jsonb not null default '{}'::jsonb;

comment on column profile.username is
  'URL-safe identifier for /profile/[username] routing. Unique partial index added in migration 124.';
comment on column profile.profile_description is
  'Optional public bio. Max 2000 chars enforced at app layer.';
comment on column profile.account_preferences is
  'JSONB for user preferences (notification settings, display options, etc.).';