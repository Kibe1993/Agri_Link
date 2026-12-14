-- D2-002: Create geographical_entity table with 7-level hierarchy
-- Spec: §5.3.1 R1 (managed geographical hierarchy — 7 levels)
-- Spec: §5.3.1 R2 (distinct administrative classifications)
-- Spec: §6.6 (geographical entity data constraints)

create type geo_entity_type_enum as enum (
  'country',
  'region',
  'county',
  'constituency',
  'sub_county',
  'ward',
  'locality'
);

create table geographical_entity (
  id uuid primary key default gen_random_uuid(),
  entity_type geo_entity_type_enum not null,
  name text not null,
  slug text not null,
  parent_id uuid references geographical_entity (id) on delete restrict,
  geo_point geography (Point, 4326),
  is_verified boolean not null default false,
  aliases text[] not null default '{}',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint uq_geo_entity_slug unique (slug)
);

create index idx_geo_parent on geographical_entity (parent_id);
create index idx_geo_type on geographical_entity (entity_type);
create index idx_geo_slug on geographical_entity (slug);
create index idx_geo_point on geographical_entity using gist (geo_point);

alter table geographical_entity enable row level security;

create policy geo_select_public
  on geographical_entity for select
  using (true);

create or replace function update_geo_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trg_geo_updated_at
  before update on geographical_entity
  for each row execute function update_geo_updated_at();