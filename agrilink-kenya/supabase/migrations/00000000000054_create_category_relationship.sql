-- D5-001: category_relationship table
-- §5.6.1 R1 (managed relationships), R7 (directionality), §6.5 (data constraints)

create type if not exists category_relationship_type_enum as enum (
  'directional',
  'bidirectional'
);

create table if not exists category_relationship (
  id uuid primary key default gen_random_uuid(),
  source_category_id uuid not null references category(id) on delete cascade,
  target_category_id uuid not null references category(id) on delete cascade,
  relationship_type category_relationship_type_enum not null default 'bidirectional',
  display_label text not null default 'Related products you might need',
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint unique_category_relationship unique (source_category_id, target_category_id),
  constraint no_self_relationship check (source_category_id != target_category_id)
);

create index if not exists idx_cat_rel_source
  on category_relationship(source_category_id)
  where is_active = true;

create index if not exists idx_cat_rel_target
  on category_relationship(target_category_id)
  where is_active = true and relationship_type = 'bidirectional';

alter table category_relationship enable row level security;

create policy "public_read_active_relationships"
  on category_relationship for select
  using (is_active = true);

create policy "admin_write_relationships"
  on category_relationship for all
  using (is_admin())
  with check (is_admin());