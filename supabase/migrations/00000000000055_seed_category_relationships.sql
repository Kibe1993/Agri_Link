-- D5-002: Seed agricultural category relationships
-- §5.6.1 R2 (pigs), R3 (poultry), R4 (dairy)

insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, rel.rtype::category_relationship_type_enum, rel.label, rel.sort_order
from category s
cross join category t
cross join (values
  ('pigs', 'pig-feed', 'bidirectional', 'Related products you might need', 1),
  ('pigs', 'drinkers', 'bidirectional', 'Related products you might need', 2),
  ('pigs', 'housing-equipment', 'bidirectional', 'Related products you might need', 3),
  ('pigs', 'veterinary-services', 'bidirectional', 'Related products you might need', 4),
  ('poultry', 'eggs', 'bidirectional', 'Related products you might need', 1),
  ('poultry', 'chicken-feed', 'bidirectional', 'Related products you might need', 2),
  ('poultry', 'feed-trays', 'bidirectional', 'Related products you might need', 3),
  ('poultry', 'feeders', 'bidirectional', 'Related products you might need', 4),
  ('poultry', 'drinkers', 'bidirectional', 'Related products you might need', 5),
  ('poultry', 'brooders', 'bidirectional', 'Related products you might need', 6),
  ('poultry', 'incubators', 'bidirectional', 'Related products you might need', 7),
  ('cattle', 'dairy-meal', 'bidirectional', 'Related products you might need', 1),
  ('cattle', 'milking-equipment', 'bidirectional', 'Related products you might need', 2),
  ('cattle', 'veterinary-services', 'bidirectional', 'Related products you might need', 3),
  ('goats', 'goat-feed', 'bidirectional', 'Related products you might need', 1),
  ('goats', 'veterinary-services', 'bidirectional', 'Related products you might need', 2),
  ('sheep', 'veterinary-services', 'bidirectional', 'Related products you might need', 1),
  ('maize', 'seeds', 'bidirectional', 'Related products you might need', 1),
  ('maize', 'fertilisers', 'bidirectional', 'Related products you might need', 2),
  ('maize', 'sprayers', 'bidirectional', 'Related products you might need', 3),
  ('beans', 'seeds', 'bidirectional', 'Related products you might need', 1),
  ('beans', 'fertilisers', 'bidirectional', 'Related products you might need', 2),
  ('potatoes', 'seeds', 'bidirectional', 'Related products you might need', 1),
  ('potatoes', 'fertilisers', 'bidirectional', 'Related products you might need', 2)
) as rel(source_slug, target_slug, rtype, label, sort_order)
where s.slug = rel.source_slug and t.slug = rel.target_slug
on conflict (source_category_id, target_category_id) do nothing;

insert into category_relationship (source_category_id, target_category_id, relationship_type, display_label, sort_order)
select s.id, t.id, rel.rtype::category_relationship_type_enum, rel.label, rel.sort_order
from category s
cross join category t
cross join (values
  ('livestock', 'veterinary-services', 'directional', 'Veterinary services for livestock', 1),
  ('crops-produce', 'fertilisers', 'directional', 'Fertilisers for your crops', 1),
  ('crops-produce', 'seeds', 'directional', 'Seeds for your crops', 2)
) as rel(source_slug, target_slug, rtype, label, sort_order)
where s.slug = rel.source_slug and t.slug = rel.target_slug
on conflict (source_category_id, target_category_id) do nothing;