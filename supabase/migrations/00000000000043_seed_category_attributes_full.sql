-- D1-001: Seed category_attribute rows for all category types
-- Spec: §5.2.1 R4-R9, F-CAT-5

-- Helper: insert attributes for a category identified by slug
-- Livestock attributes (R4)
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, a.name, a.key, a.dtype::attribute_data_type_enum, a.required, a.filterable, a.opts::jsonb, a.sort_order
from category c
cross join (values
  ('Species', 'species', 'select', true, true, '["cattle","goat","sheep","pig","rabbit","camel"]', 1),
  ('Breed', 'breed', 'text', false, true, null, 2),
  ('Age', 'age', 'number', false, true, null, 3),
  ('Age Unit', 'age_unit', 'select', false, false, '["days","weeks","months","years"]', 4),
  ('Sex', 'sex', 'select', false, true, '["male","female","mixed"]', 5),
  ('Weight (kg)', 'weight', 'number', false, true, null, 6),
  ('Purpose', 'purpose', 'select', false, true, '["breeding","dairy","meat","draft","pet"]', 7),
  ('Health Status', 'health', 'text', false, false, null, 8),
  ('Vaccination', 'vaccination', 'boolean', false, false, null, 9),
  ('Price Basis', 'price_basis', 'select', false, false, '["per_head","per_kg","per_lot"]', 10)
) as a(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'livestock'
on conflict do nothing;

-- Crops & Produce attributes (R5)
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, a.name, a.key, a.dtype::attribute_data_type_enum, a.required, a.filterable, a.opts::jsonb, a.sort_order
from category c
cross join (values
  ('Crop', 'crop', 'text', true, true, null, 1),
  ('Variety', 'variety', 'text', false, true, null, 2),
  ('Grade/Quality', 'grade', 'select', false, true, '["grade_a","grade_b","grade_c","organic"]', 3),
  ('Harvest Date', 'harvest_date', 'text', false, false, null, 4),
  ('Availability Date', 'availability_date', 'text', false, false, null, 5),
  ('Packaging', 'packaging', 'select', false, false, '["bags","crates","bulk","bales"]', 6),
  ('Min Order Quantity', 'min_order_quantity', 'number', false, false, null, 7)
) as a(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'crops-produce'
on conflict do nothing;

-- Poultry attributes
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, a.name, a.key, a.dtype::attribute_data_type_enum, a.required, a.filterable, a.opts::jsonb, a.sort_order
from category c
cross join (values
  ('Bird Type', 'bird_type', 'select', true, true, '["broiler","layer","indigenous","duck","turkey"]', 1),
  ('Breed', 'breed', 'text', false, true, null, 2),
  ('Age', 'age', 'number', false, true, null, 3),
  ('Purpose', 'purpose', 'select', false, true, '["meat","eggs","breeding"]', 4),
  ('Health Status', 'health', 'text', false, false, null, 5)
) as a(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'poultry'
on conflict do nothing;

-- Dairy & Animal Products attributes (R6)
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, a.name, a.key, a.dtype::attribute_data_type_enum, a.required, a.filterable, a.opts::jsonb, a.sort_order
from category c
cross join (values
  ('Product Type', 'product_type', 'select', true, true, '["milk","yoghurt","honey","meat","eggs","cheese"]', 1),
  ('Packaging', 'packaging', 'select', false, false, '["litres","kg","packs","bulk"]', 2),
  ('Collection Frequency', 'collection_frequency', 'select', false, false, '["daily","weekly","bi_weekly","monthly"]', 3),
  ('Quality', 'quality', 'text', false, true, null, 4),
  ('Availability Date', 'availability_date', 'text', false, false, null, 5)
) as a(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'dairy-animal-products'
on conflict do nothing;

-- Equipment & Machinery attributes (R8)
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, a.name, a.key, a.dtype::attribute_data_type_enum, a.required, a.filterable, a.opts::jsonb, a.sort_order
from category c
cross join (values
  ('Equipment Type', 'equipment_type', 'select', true, true, '["tractor","plough","harvester","pump","sprayer","incubator","brooder"]', 1),
  ('Brand', 'brand', 'text', false, true, null, 2),
  ('Model', 'model', 'text', false, false, null, 3),
  ('Capacity', 'capacity', 'text', false, true, null, 4),
  ('Condition', 'condition', 'select', false, true, '["new","used","refurbished"]', 5),
  ('Power Source', 'power_source', 'select', false, true, '["electric","petrol","diesel","manual","solar"]', 6)
) as a(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'equipment-machinery'
on conflict do nothing;

-- Agricultural Inputs attributes (R7)
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, a.name, a.key, a.dtype::attribute_data_type_enum, a.required, a.filterable, a.opts::jsonb, a.sort_order
from category c
cross join (values
  ('Product Type', 'product_type', 'select', true, true, '["fertiliser","seed","pesticide","feed","veterinary"]', 1),
  ('Brand', 'brand', 'text', false, true, null, 2),
  ('Formulation', 'formulation', 'text', false, false, null, 3),
  ('Target', 'target_crop_or_animal', 'text', false, true, null, 4),
  ('Pack Size', 'pack_size', 'text', false, false, null, 5),
  ('Stock Status', 'stock_status', 'select', false, false, '["in_stock","limited","out_of_stock"]', 6)
) as a(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'agricultural-inputs'
on conflict do nothing;

-- Agricultural Services attributes (R9)
insert into category_attribute (category_id, attribute_name, attribute_key, data_type, is_required, is_filterable, options, sort_order)
select c.id, a.name, a.key, a.dtype::attribute_data_type_enum, a.required, a.filterable, a.opts::jsonb, a.sort_order
from category c
cross join (values
  ('Service Type', 'service_type', 'select', true, true, '["transport","ploughing","veterinary","consulting","repair","irrigation"]', 1),
  ('Service Area', 'service_area', 'text', false, true, null, 2),
  ('Availability', 'availability', 'select', false, false, '["available","limited","unavailable"]', 3),
  ('Qualifications', 'qualifications', 'text', false, false, null, 4),
  ('Pricing Basis', 'pricing_basis', 'select', false, false, '["per_hour","per_day","per_job","per_acre","fixed"]', 5)
) as a(name, key, dtype, required, filterable, opts, sort_order)
where c.slug = 'agricultural-services'
on conflict do nothing;