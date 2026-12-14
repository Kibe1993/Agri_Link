-- D1-003: Add is_active column to category_attribute for soft delete
alter table category_attribute add column if not exists is_active boolean not null default true;
create index if not exists idx_category_attribute_active on category_attribute(is_active) where is_active = true;