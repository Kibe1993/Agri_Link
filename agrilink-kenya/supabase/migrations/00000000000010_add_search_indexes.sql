-- Add FTS tsvector column and search indexes.

alter table listing add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored;

create index if not exists idx_listing_search_vector on listing using gin (search_vector);
create index if not exists idx_listing_title_trigram on listing using gin (title extensions.gin_trgm_ops);