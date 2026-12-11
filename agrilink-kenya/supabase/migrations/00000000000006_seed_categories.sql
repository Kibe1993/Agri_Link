-- Seed 7 main categories with subcategories and attribute definitions.
-- Uses a CTE to insert parent categories first, then subcategories.

with main_categories as (
  insert into category (name, slug, description, sort_order) values
    ('Crops & Produce', 'crops-produce', 'Maize, beans, potatoes, fruits, vegetables', 1),
    ('Livestock', 'livestock', 'Cattle, goats, sheep, pigs, camels', 2),
    ('Poultry', 'poultry', 'Broilers, layers, indigenous chickens, eggs', 3),
    ('Dairy & Animal Products', 'dairy-animal-products', 'Milk, yoghurt, honey, meat', 4),
    ('Farm Equipment & Machinery', 'equipment-machinery', 'Tractors, ploughs, harvesters, pumps', 5),
    ('Agricultural Inputs', 'agricultural-inputs', 'Seeds, fertilisers, feeds, veterinary supplies', 6),
    ('Agricultural Services', 'agricultural-services', 'Transport, ploughing, veterinary, consulting', 7)
  on conflict (slug) do nothing
  returning id, slug
)
select * from main_categories;

-- Subcategories for Crops & Produce
insert into category (name, slug, parent_id, sort_order)
select sub.name, sub.slug, c.id, sub.sort_order
from category c
cross join (values
  ('Maize', 'maize', 1),
  ('Beans', 'beans', 2),
  ('Rice', 'rice', 3),
  ('Potatoes', 'potatoes', 4),
  ('Tomatoes', 'tomatoes', 5),
  ('Onions', 'onions', 6),
  ('Avocados', 'avocados', 7),
  ('Bananas', 'bananas', 8)
) as sub(name, slug, sort_order)
where c.slug = 'crops-produce'
on conflict (slug) do nothing;

-- Subcategories for Livestock
insert into category (name, slug, parent_id, sort_order)
select sub.name, sub.slug, c.id, sub.sort_order
from category c
cross join (values
  ('Cattle', 'cattle', 1),
  ('Goats', 'goats', 2),
  ('Sheep', 'sheep', 3),
  ('Pigs', 'pigs', 4),
  ('Rabbits', 'rabbits', 5),
  ('Camels', 'camels', 6)
) as sub(name, slug, sort_order)
where c.slug = 'livestock'
on conflict (slug) do nothing;

-- Subcategories for Poultry
insert into category (name, slug, parent_id, sort_order)
select sub.name, sub.slug, c.id, sub.sort_order
from category c
cross join (values
  ('Broilers', 'broilers', 1),
  ('Layers', 'layers', 2),
  ('Indigenous Chickens', 'indigenous-chickens', 3),
  ('Eggs', 'eggs', 4)
) as sub(name, slug, sort_order)
where c.slug = 'poultry'
on conflict (slug) do nothing;

-- Subcategories for Dairy
insert into category (name, slug, parent_id, sort_order)
select sub.name, sub.slug, c.id, sub.sort_order
from category c
cross join (values
  ('Fresh Milk', 'fresh-milk', 1),
  ('Honey', 'honey', 2),
  ('Meat', 'meat', 3)
) as sub(name, slug, sort_order)
where c.slug = 'dairy-animal-products'
on conflict (slug) do nothing;

-- Subcategories for Equipment
insert into category (name, slug, parent_id, sort_order)
select sub.name, sub.slug, c.id, sub.sort_order
from category c
cross join (values
  ('Tractors', 'tractors', 1),
  ('Ploughs', 'ploughs', 2),
  ('Irrigation Equipment', 'irrigation-equipment', 3),
  ('Sprayers', 'sprayers', 4)
) as sub(name, slug, sort_order)
where c.slug = 'equipment-machinery'
on conflict (slug) do nothing;

-- Subcategories for Inputs
insert into category (name, slug, parent_id, sort_order)
select sub.name, sub.slug, c.id, sub.sort_order
from category c
cross join (values
  ('Seeds', 'seeds', 1),
  ('Fertilisers', 'fertilisers', 2),
  ('Animal Feeds', 'animal-feeds', 3),
  ('Veterinary Supplies', 'veterinary-supplies', 4)
) as sub(name, slug, sort_order)
where c.slug = 'agricultural-inputs'
on conflict (slug) do nothing;

-- Subcategories for Services
insert into category (name, slug, parent_id, sort_order)
select sub.name, sub.slug, c.id, sub.sort_order
from category c
cross join (values
  ('Transport', 'transport', 1),
  ('Ploughing', 'ploughing', 2),
  ('Veterinary Services', 'veterinary-services', 3),
  ('Farm Labour', 'farm-labour', 4)
) as sub(name, slug, sort_order)
where c.slug = 'agricultural-services'
on conflict (slug) do nothing;

-- Category attributes for Cattle
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, attr.* from category c
cross join (values
  ('Breed', 'breed', 'select'::attribute_data_type_enum, true, true, '["Friesian","Boran","Sahiwal","Ankole","Zebu","Mixed"]'::jsonb, 1),
  ('Approximate age', 'age', 'text'::attribute_data_type_enum, false, false, null::jsonb, 2),
  ('Approximate weight (kg)', 'weight', 'number'::attribute_data_type_enum, false, true, null::jsonb, 3),
  ('Health information', 'health', 'text'::attribute_data_type_enum, false, false, null::jsonb, 4)
) as attr(attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
where c.slug = 'cattle'
on conflict (category_id, attribute_key) do nothing;

-- Category attributes for Maize
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, attr.* from category c
cross join (values
  ('Variety', 'variety', 'select'::attribute_data_type_enum, false, true, '["Hybrid","Composite","Local","Other"]'::jsonb, 1),
  ('Moisture content (%)', 'moisture', 'number'::attribute_data_type_enum, false, false, null::jsonb, 2),
  ('Harvest period', 'harvest_period', 'text'::attribute_data_type_enum, false, false, null::jsonb, 3),
  ('Packaging', 'packaging', 'select'::attribute_data_type_enum, false, false, '["Bags","Bulk","Other"]'::jsonb, 4)
) as attr(attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
where c.slug = 'maize'
on conflict (category_id, attribute_key) do nothing;