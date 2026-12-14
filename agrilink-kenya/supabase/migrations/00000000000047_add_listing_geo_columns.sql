-- D2-003: Add listing geo columns
-- Spec: §5.3.1 R1 (listings can be at sub-county/ward/locality level)
-- Spec: §5.3.1 R15 (lat/long consent for radius)

alter table listing
  add column geo_point geography (Point, 4326),
  add column geo_entity_id uuid references geographical_entity (id) on delete set null;

create index idx_listing_geo_point on listing using gist (geo_point);
create index idx_listing_geo_entity on listing (geo_entity_id);