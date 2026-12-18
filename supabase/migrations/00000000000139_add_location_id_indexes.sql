-- Migration 139: Add indexes on location_id columns
-- Speeds up location-based filtering for listings, service offerings, and institutional offerings.
-- Design ref: prod_remediation design.md §2.3.3 migration 139
-- Spec ref: §5.14.1 rule 1 (location index)

-- listing.location_id (migration 7, line 12 — had no index)
create index if not exists idx_listing_location
  on listing(location_id);

-- service_offering.location_id (migration 80, line 15 — had no index)
create index if not exists idx_service_offering_location
  on service_offering(location_id);

-- institutional_offering.location_id (migration 82, line 15 — had no index)
create index if not exists idx_institutional_offering_location
  on institutional_offering(location_id);