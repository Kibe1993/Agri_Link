-- Seed demo seller profiles, listings, and listing images.
-- Idempotent: uses on conflict do nothing and checks for existing rows.
-- Profiles use synthetic clerk_user_id values (seed_seller_001..006).

-- Seed seller profiles
insert into profile (clerk_user_id, full_name, phone_number, county_id, locality, account_type, is_active, onboarding_completed)
select
  v.clerk_user_id, v.full_name, v.phone_number, c.id, v.locality, v.account_type::account_type_enum, true, true
from (values
  ('seed_seller_001', 'James Mwangi', '0722334455', 'Nakuru', 'Naivasha', 'individual'),
  ('seed_seller_002', 'Grace Wanjiku', '0711223344', 'Kiambu', 'Thika', 'business'),
  ('seed_seller_003', 'Samuel Kiprop', '0733445566', 'Uasin Gishu', 'Eldoret', 'individual'),
  ('seed_seller_004', 'Fatuma Auma', '0788990011', 'Kisumu', 'Ahero', 'individual'),
  ('seed_seller_005', 'Peter Mutua', '0755667788', 'Machakos', 'Machakos town', 'business'),
  ('seed_seller_006', 'Mary Njeri', '0700112233', 'Nyeri', 'Othaya', 'individual')
) as v(clerk_user_id, full_name, phone_number, county_name, locality, account_type)
join county c on c.name = v.county_name
on conflict (clerk_user_id) do nothing;

-- Seed listings (idempotent by slug)
-- Each listing references seller by clerk_user_id and category by slug.
insert into listing (
  seller_profile_id, category_id, location_id, title, slug, reference,
  description, price, price_unit, quantity_available, quantity_unit,
  condition, attributes, status, moderation_status, is_featured,
  published_at, expires_at, views_count
)
select
  p.id, cat.id, cnt.id, v.title, v.slug, v.reference,
  v.description, v.price, v.price_unit, v.quantity_available, v.quantity_unit,
  v.condition::listing_condition_enum, v.attributes::jsonb,
  'active'::listing_status_enum, 'approved'::moderation_status_enum, v.is_featured,
  now(), now() + interval '60 days', v.views_count
from (values
  ('seed_seller_001', 'maize', 'Nakuru', 'Grade A Dry Maize — 90kg bags', 'grade-a-dry-maize-90kg-bags', 'AGR-SEED-001', 'Well-dried yellow maize from Nakuru. Moisture content below 13%. Clean and ready for market. Minimum order 5 bags.', 4200, 'per 90kg bag', 200, 'bags', 'not_applicable', '{"variety":"Hybrid","moisture":12.5,"packaging":"Bags"}', true, 42),
  ('seed_seller_002', 'tomatoes', 'Kiambu', 'Fresh Roma Tomatoes — Farm gate price', 'fresh-roma-tomatoes-farm-gate-price', 'AGR-SEED-002', 'Ripe Roma tomatoes from Thika greenhouses. Picked fresh daily. Suitable for retail and restaurants. Grade A quality.', 80, 'per crate', 150, 'crates', 'not_applicable', '{"variety":"Roma","packaging":"Crates"}', true, 35),
  ('seed_seller_003', 'cattle', 'Uasin Gishu', 'Friesian Heifer — 18 months, in-calf', 'friesian-heifer-18-months-in-calf', 'AGR-SEED-003', 'Healthy Friesian heifer from Eldoret. 18 months old, confirmed in-calf by vet. Vaccinated and dewormed. Good milk production lineage.', 65000, 'per head', 1, 'head', 'not_applicable', '{"breed":"Friesian","age":"18 months","weight":380,"health":"Vaccinated, dewormed, in-calf"}', true, 28),
  ('seed_seller_004', 'rice', 'Kisumu', 'Pishori Rice — Mwea, premium grade', 'pishori-rice-mwea-premium-grade', 'AGR-SEED-004', 'Aromatic Pishori rice from Mwea irrigation scheme. Well-milled and sorted. Direct from farmer, no middleman markup.', 120, 'per kg', 500, 'kg', 'not_applicable', '{"variety":"Pishori","packaging":"Bags"}', false, 15),
  ('seed_seller_005', 'goats', 'Machakos', 'Galla Bucks — breeding quality', 'galla-bucks-breeding-quality', 'AGR-SEED-005', 'Two healthy Galla bucks, 1 year old. Good for breeding. From Machakos county. Hardy and disease-resistant breed.', 8000, 'per head', 2, 'head', 'not_applicable', '{"breed":"Galla","age":"12 months","health":"Dewormed"}', false, 10),
  ('seed_seller_006', 'avocados', 'Nyeri', 'Hass Avocados — export grade', 'hass-avocados-export-grade', 'AGR-SEED-006', 'Premium Hass avocados from Nyeri. Size 18-20 count. Export-quality, ready for packing. Weekly supply available.', 15, 'per piece', 1000, 'pieces', 'not_applicable', '{"variety":"Hass","packaging":"Bulk"}', true, 50),
  ('seed_seller_001', 'potatoes', 'Nakuru', 'Irish Potatoes — Shaba variety', 'irish-potatoes-shaba-variety', 'AGR-SEED-007', 'Large-sized Irish potatoes from Nakuru highlands. Good for chips and general consumption. 50kg bags available.', 2500, 'per 50kg bag', 100, 'bags', 'not_applicable', '{"variety":"Shaba","packaging":"Bags"}', false, 22),
  ('seed_seller_002', 'indigenous-chickens', 'Kiambu', 'Indigenous Chickens — free range', 'indigenous-chickens-free-range', 'AGR-SEED-008', 'Free-range indigenous chickens (kienyeji). 4-5 months old. Healthy and well-fed. From Kiambu county.', 800, 'per bird', 50, 'birds', 'not_applicable', '{}', false, 18),
  ('seed_seller_003', 'fresh-milk', 'Uasin Gishu', 'Fresh Cow Milk — daily supply', 'fresh-cow-milk-daily-supply', 'AGR-SEED-009', 'Fresh unprocessed cow milk from Eldoret. 20+ litres available daily. Farm gate pickup or delivery within Eldoret town.', 60, 'per litre', 20, 'litres', 'not_applicable', '{}', false, 12),
  ('seed_seller_004', 'onions', 'Kisumu', 'Red Onions — bulk supply', 'red-onions-bulk-supply', 'AGR-SEED-010', 'Dry red onions from Ahero, Kisumu county. Good keeping quality. Suitable for wholesale and retail. 50kg net bags.', 4000, 'per 50kg bag', 60, 'bags', 'not_applicable', '{"packaging":"Bags"}', false, 8),
  ('seed_seller_005', 'tractors', 'Machakos', 'Used Massey Ferguson 135 — good condition', 'used-massey-ferguson-135-good-condition', 'AGR-SEED-011', 'Massey Ferguson 135 tractor, 47HP. Recently serviced. New tyres. Comes with plough attachment. Located in Machakos.', 850000, '', 1, 'unit', 'used', '{}', true, 45),
  ('seed_seller_006', 'beans', 'Nyeri', 'Rose Coco Beans — clean and sorted', 'rose-coco-beans-clean-and-sorted', 'AGR-SEED-012', 'Rose Coco beans from Nyeri. Well-dried, sorted and graded. 90kg bags. Good for retail and wholesale.', 7200, 'per 90kg bag', 40, 'bags', 'not_applicable', '{"variety":"Rose Coco","packaging":"Bags"}', false, 14),
  ('seed_seller_001', 'eggs', 'Nakuru', 'Free-Range Eggs — tray supply', 'free-range-eggs-tray-supply', 'AGR-SEED-013', 'Fresh free-range eggs from Naivasha. Collected daily. 30-egg trays. Regular supply available for shops and hotels.', 360, 'per tray', 80, 'trays', 'not_applicable', '{}', false, 20),
  ('seed_seller_002', 'honey', 'Kiambu', 'Pure Raw Honey — 1kg jars', 'pure-raw-honey-1kg-jars', 'AGR-SEED-014', 'Unprocessed raw honey from Thika apiaries. No additives. 1kg glass jars. Lab-tested for purity.', 800, 'per kg', 50, 'jars', 'not_applicable', '{}', false, 6),
  ('seed_seller_003', 'fertilisers', 'Uasin Gishu', 'DAP Fertiliser — 50kg bags', 'dap-fertiliser-50kg-bags', 'AGR-SEED-015', 'Genuine DAP fertiliser in original 50kg bags. From Eldoret agrovet. Best price for bulk buyers.', 3500, 'per 50kg bag', 200, 'bags', 'new', '{}', false, 16),
  ('seed_seller_004', 'seeds', 'Kisumu', 'Hybrid Maize Seeds — 2kg packs', 'hybrid-maize-seeds-2kg-packs', 'AGR-SEED-016', 'Certified hybrid maize seed (H614). 2kg packs with valid certification labels. High-yielding variety for medium-altitude zones.', 1200, 'per 2kg pack', 100, 'packs', 'new', '{"variety":"H614"}', false, 11),
  ('seed_seller_005', 'sheep', 'Machakos', 'Dorper Rams — fat lambs', 'dorper-rams-fat-lambs', 'AGR-SEED-017', 'Three Dorper rams, 8 months old. Well-fed, good body condition. Ideal for breeding or slaughter. From Machakos.', 12000, 'per head', 3, 'head', 'not_applicable', '{"breed":"Dorper","age":"8 months","health":"Dewormed, vaccinated"}', false, 9),
  ('seed_seller_006', 'bananas', 'Nyeri', 'Cooking Bananas — wholesale', 'cooking-bananas-wholesale', 'AGR-SEED-018', 'Fresh cooking bananas (ng''ombe) from Othaya, Nyeri. Large bunches. Good for ripening and cooking. Wholesale prices.', 500, 'per bunch', 30, 'bunches', 'not_applicable', '{}', false, 7),
  ('seed_seller_001', 'sprayers', 'Nakuru', 'Knapsack Sprayer — 20 litre', 'knapsack-sprayer-20-litre', 'AGR-SEED-019', 'Brand new 20-litre knapsack sprayer. Adjustable nozzle. Comfortable straps. Suitable for pesticide and fertiliser application.', 2500, '', 15, 'units', 'new', '{}', false, 5),
  ('seed_seller_003', 'animal-feeds', 'Uasin Gishu', 'Dairy Meal — 50kg bags', 'dairy-meal-50kg-bags', 'AGR-SEED-020', 'High-protein dairy meal for lactating cows. 50kg bags from Eldoret. Improves milk yield. Genuine product.', 2800, 'per 50kg bag', 80, 'bags', 'new', '{}', false, 13)
) as v(clerk_user_id, cat_slug, county_name, title, slug, reference, description, price, price_unit, quantity_available, quantity_unit, condition, attributes, is_featured, views_count)
join profile p on p.clerk_user_id = v.clerk_user_id
join category cat on cat.slug = v.cat_slug
join county cnt on cnt.name = v.county_name
on conflict (slug) do nothing;

-- Seed listing images (idempotent by storage_path)
insert into listing_image (listing_id, storage_path, image_url, thumbnail_url, display_order, is_primary)
select
  l.id, 'seed/' || l.id || '/primary', v.image_url, v.image_url, 0, true
from (values
  ('grade-a-dry-maize-90kg-bags', 'https://images.unsplash.com/photo-1601593768-d0a76e1e0b51?w=800&q=80&auto=format&fit=crop'),
  ('fresh-roma-tomatoes-farm-gate-price', 'https://images.unsplash.com/photo-1592924270481-65c0e0a0f7d2?w=800&q=80&auto=format&fit=crop'),
  ('friesian-heifer-18-months-in-calf', 'https://images.unsplash.com/photo-16050007577-83cc7d5f2b32?w=800&q=80&auto=format&fit=crop'),
  ('pishori-rice-mwea-premium-grade', 'https://images.unsplash.com/photo-1586206347226-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('galla-bucks-breeding-quality', 'https://images.unsplash.com/photo-1546216135-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('hass-avocados-export-grade', 'https://images.unsplash.com/photo-1601744778214-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('irish-potatoes-shaba-variety', 'https://images.unsplash.com/photo-1568905211525-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('indigenous-chickens-free-range', 'https://images.unsplash.com/photo-1548553994-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('fresh-cow-milk-daily-supply', 'https://images.unsplash.com/photo-1563636636666-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('red-onions-bulk-supply', 'https://images.unsplash.com/photo-1568905211525-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('used-massey-ferguson-135-good-condition', 'https://images.unsplash.com/photo-1595378984-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('rose-coco-beans-clean-and-sorted', 'https://images.unsplash.com/photo-1515543064668-7a6f4f4f4f4f?w=800&q=80&auto=format&fit=crop'),
  ('free-range-eggs-tray-supply', 'https://images.unsplash.com/photo-1602746139426-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('pure-raw-honey-1kg-jars', 'https://images.unsplash.com/photo-1587025985f8e-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('dap-fertiliser-50kg-bags', 'https://images.unsplash.com/photo-1595378984-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('hybrid-maize-seeds-2kg-packs', 'https://images.unsplash.com/photo-1595378984-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('dorper-rams-fat-lambs', 'https://images.unsplash.com/photo-1604517984290-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('cooking-bananas-wholesale', 'https://images.unsplash.com/photo-1571776134226-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('knapsack-sprayer-20-litre', 'https://images.unsplash.com/photo-1605378984-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop'),
  ('dairy-meal-50kg-bags', 'https://images.unsplash.com/photo-1595378984-5f8e8e8e8e8e?w=800&q=80&auto=format&fit=crop')
) as v(listing_slug, image_url)
join listing l on l.slug = v.listing_slug
on conflict (storage_path) do nothing;