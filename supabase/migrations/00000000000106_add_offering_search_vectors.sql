-- Fix OP-1: Add search_vector columns to service_offering and institutional_offering.
--
-- Root cause: Migration 96 created search_service_offerings and
-- search_institutional_offerings RPCs that reference s.search_vector and
-- io.search_vector, but these columns were never created on the tables.
-- The RPCs threw "column does not exist" at runtime — search was completely broken.
--
-- Fix: Add generated tsvector columns (same pattern as listing.search_vector
-- from migration 10) and GIN indexes for full-text search.
--
-- OP-2 (listing.locality reference in match_saved_searches RPCs) was already
-- fixed by migration 68 (rewritten to use geo_entity_id + ST_DWithin).

-- service_offering: add search_vector
alter table service_offering
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored;

create index if not exists idx_service_offering_search_vector
  on service_offering using gin (search_vector);

create index if not exists idx_service_offering_title_trigram
  on service_offering using gin (title extensions.gin_trgm_ops);

-- institutional_offering: add search_vector
alter table institutional_offering
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored;

create index if not exists idx_institutional_offering_search_vector
  on institutional_offering using gin (search_vector);

create index if not exists idx_institutional_offering_title_trigram
  on institutional_offering using gin (title extensions.gin_trgm_ops);