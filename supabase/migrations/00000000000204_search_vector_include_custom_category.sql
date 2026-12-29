-- Migration 204: Update search_vector trigger to include custom_category
--
-- Adds custom_category text to the listing search_vector tsvector so that
-- listings with custom categories are discoverable via keyword search.

-- 1. Update the search vector function to include custom_category
create or replace function public.listing_search_vector_update()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  new.search_vector :=
    setweight(to_tsvector('english', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(
      (select c.name from category c where c.id = new.category_id), ''
    )), 'B') ||
    setweight(to_tsvector('english', coalesce(new.custom_category, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'C');
  return new;
end;
$$;

-- 2. Recreate the trigger to fire on custom_category changes too
drop trigger if exists trg_listing_search_vector on public.listing;

create trigger trg_listing_search_vector
  before insert or update of title, description, category_id, custom_category
  on public.listing
  for each row
  execute function public.listing_search_vector_update();

-- 3. No backfill needed: all existing listings have custom_category = null
-- (added in migration 201). The trigger above handles new inserts/updates.