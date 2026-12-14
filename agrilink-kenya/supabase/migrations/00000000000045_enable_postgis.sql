-- D2-001: Enable PostGIS extension for geographic distance calculations
-- Spec: §5.3.1 R10 (proper geographic-distance calculation via ST_DWithin)

create extension if not exists postgis;
create extension if not exists postgis_geography;