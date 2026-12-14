-- Category and category_attribute tables.

create table if not exists category (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text,
  parent_id uuid references category(id) on delete set null,
  image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index idx_category_parent_id on category(parent_id);
create index idx_category_slug on category(slug);
create index idx_category_active on category(is_active) where is_active = true;

create type attribute_data_type_enum as enum ('text', 'number', 'select', 'boolean');

create table if not exists category_attribute (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references category(id) on delete cascade,
  attribute_name text not null,
  attribute_key text not null,
  data_type attribute_data_type_enum not null,
  is_required boolean not null default false,
  is_filterable boolean not null default false,
  options jsonb,
  sort_order integer not null default 0,
  unique (category_id, attribute_key)
);

create index idx_category_attribute_category_id on category_attribute(category_id);
create index idx_category_attribute_filterable on category_attribute(category_id) where is_filterable = true;

-- RLS
alter table category enable row level security;
alter table category_attribute enable row level security;

create policy "public read active categories"
  on category for select
  using (is_active = true);

create policy "public read category attributes"
  on category_attribute for select
  using (true);