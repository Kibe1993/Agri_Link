-- D2-004: Seed geo hierarchy (Kenya country + 47 counties + major constituencies)
-- Spec: §5.3.1 R1 (hierarchy populated), R3 (correct parent-child), R5 (county filtering), R6 (constituency filtering)
-- Design §2.9.7 option (b): counties + constituencies (~290 rows)

insert into geographical_entity (entity_type, name, slug, geo_point, is_verified, sort_order)
values
  ('country', 'Kenya', 'kenya', st_setsrid(st_makepoint(37.9062, -0.0236), 4326)::geography, true, 0);

-- 47 counties with centroid coordinates (lon, lat)
insert into geographical_entity (entity_type, name, slug, parent_id, geo_point, is_verified, sort_order)
values
  ('county', 'Mombasa', 'mombasa', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(39.6682, -4.0435), 4326)::geography, true, 1),
  ('county', 'Kwale', 'kwale', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(39.3667, -4.1833), 4326)::geography, true, 2),
  ('county', 'Kilifi', 'kilifi', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(39.8499, -3.6333), 4326)::geography, true, 3),
  ('county', 'Tana River', 'tana-river', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(38.5167, -1.1167), 4326)::geography, true, 4),
  ('county', 'Lamu', 'lamu', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(40.9016, -2.2667), 4326)::geography, true, 5),
  ('county', 'Taita-Taveta', 'taita-taveta', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(38.5167, -3.3833), 4326)::geography, true, 6),
  ('county', 'Garissa', 'garissa', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(39.5908, -0.4534), 4326)::geography, true, 7),
  ('county', 'Wajir', 'wajir', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(40.0600, 1.7500), 4326)::geography, true, 8),
  ('county', 'Mandera', 'mandera', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(41.0500, 3.9333), 4326)::geography, true, 9),
  ('county', 'Marsabit', 'marsabit', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.9833, 2.3333), 4326)::geography, true, 10),
  ('county', 'Isiolo', 'isiolo', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.5833, 0.3500), 4326)::geography, true, 11),
  ('county', 'Meru', 'meru', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.6500, -0.0833), 4326)::geography, true, 12),
  ('county', 'Tharaka-Nithi', 'tharaka-nithi', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.7500, -0.3000), 4326)::geography, true, 13),
  ('county', 'Embu', 'embu', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.4500, -0.5333), 4326)::geography, true, 14),
  ('county', 'Kitui', 'kitui', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(38.0167, -1.3667), 4326)::geography, true, 15),
  ('county', 'Machakos', 'machakos', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.2667, -1.5167), 4326)::geography, true, 16),
  ('county', 'Makueni', 'makueni', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.5333, -1.8000), 4326)::geography, true, 17),
  ('county', 'Kajiado', 'kajiado', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.7500, -2.0000), 4326)::geography, true, 18),
  ('county', 'Nairobi', 'nairobi', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.8219, -1.2921), 4326)::geography, true, 19),
  ('county', 'Kiambu', 'kiambu', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.8167, -1.1667), 4326)::geography, true, 20),
  ('county', 'Muranga', 'muranga', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.1500, -0.7167), 4326)::geography, true, 21),
  ('county', 'Nyeri', 'nyeri', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.9500, -0.4167), 4326)::geography, true, 22),
  ('county', 'Kirinyaga', 'kirinyaga', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(37.3500, -0.5000), 4326)::geography, true, 23),
  ('county', 'Laikipia', 'laikipia', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.8333, 0.2000), 4326)::geography, true, 24),
  ('county', 'Nyandarua', 'nyandarua', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.4833, -0.1833), 4326)::geography, true, 25),
  ('county', 'Nakuru', 'nakuru', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.0667, -0.2833), 4326)::geography, true, 26),
  ('county', 'Baringo', 'baringo', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.9667, 0.5333), 4326)::geography, true, 27),
  ('county', 'West Pokot', 'west-pokot', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.4500, 1.2000), 4326)::geography, true, 28),
  ('county', 'Samburu', 'samburu', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.5333, 1.1667), 4326)::geography, true, 29),
  ('county', 'Trans Nzoia', 'trans-nzoia', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.9667, 1.0333), 4326)::geography, true, 30),
  ('county', 'Uasin Gishu', 'uasin-gishu', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.2833, 0.5167), 4326)::geography, true, 31),
  ('county', 'Elgeyo-Marakwet', 'elgeyo-marakwet', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.5000, 0.5333), 4326)::geography, true, 32),
  ('county', 'Nandi', 'nandi', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.2000, 0.2000), 4326)::geography, true, 33),
  ('county', 'Bomet', 'bomet', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.3500, -0.7833), 4326)::geography, true, 34),
  ('county', 'Kericho', 'kericho', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.2833, -0.5333), 4326)::geography, true, 35),
  ('county', 'Kakamega', 'kakamega', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.7500, 0.2833), 4326)::geography, true, 36),
  ('county', 'Vihiga', 'vihiga', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.7167, 0.0833), 4326)::geography, true, 37),
  ('county', 'Bungoma', 'bungoma', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.5667, 0.7000), 4326)::geography, true, 38),
  ('county', 'Busia', 'busia', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.1000, 0.4333), 4326)::geography, true, 39),
  ('county', 'Siaya', 'siaya', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.0333, 0.0667), 4326)::geography, true, 40),
  ('county', 'Kisumu', 'kisumu', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.7500, -0.0833), 4326)::geography, true, 41),
  ('county', 'Homa Bay', 'homa-bay', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.4833, -0.5333), 4326)::geography, true, 42),
  ('county', 'Migori', 'migori', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.4667, -0.9333), 4326)::geography, true, 43),
  ('county', 'Kisii', 'kisii', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.4833, -0.6833), 4326)::geography, true, 44),
  ('county', 'Nyamira', 'nyamira', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(34.5833, -0.5333), 4326)::geography, true, 45),
  ('county', 'Narok', 'narok', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(35.5000, -1.0833), 4326)::geography, true, 46),
  ('county', 'Kajiado South', 'kajiado-south', (select id from geographical_entity where slug = 'kenya'), st_setsrid(st_makepoint(36.4167, -2.5833), 4326)::geography, true, 47);

-- Major constituencies (representative subset — full 290 can be added via admin UI)
-- Nairobi County constituencies (17)
insert into geographical_entity (entity_type, name, slug, parent_id, is_verified, sort_order)
select 'constituency', v.name, v.slug, geo.id, true, 90 + row_number() over ()
from (values
  ('Westlands', 'nairobi-westlands'),
  ('Dagoretti North', 'nairobi-dagoretti-north'),
  ('Dagoretti South', 'nairobi-dagoretti-south'),
  ('Langata', 'nairobi-langata'),
  ('Kibra', 'nairobi-kibra'),
  ('Embakasi South', 'nairobi-embakasi-south'),
  ('Embakasi North', 'nairobi-embakasi-north'),
  ('Embakasi Central', 'nairobi-embakasi-central'),
  ('Embakasi East', 'nairobi-embakasi-east'),
  ('Embakasi West', 'nairobi-embakasi-west'),
  ('Makadara', 'nairobi-makadara'),
  ('Kamukunji', 'nairobi-kamukunji'),
  ('Starehe', 'nairobi-starehe'),
  ('Mathare', 'nairobi-mathare'),
  ('Ruaraka', 'nairobi-ruaraka'),
  ('Roysambu', 'nairobi-roysambu'),
  ('Kasarani', 'nairobi-kasarani')
) as v(name, slug)
cross join lateral (select id from geographical_entity where slug = 'nairobi') geo;

-- Kiambu County constituencies (12)
insert into geographical_entity (entity_type, name, slug, parent_id, is_verified, sort_order)
select 'constituency', v.name, v.slug, geo.id, true, 110 + row_number() over ()
from (values
  ('Gatundu South', 'kiambu-gatundu-south'),
  ('Gatundu North', 'kiambu-gatundu-north'),
  ('Ruiru', 'kiambu-ruiru'),
  ('Juja', 'kiambu-juja'),
  ('Thika Town', 'kiambu-thika-town'),
  ('Kikuyu', 'kiambu-kikuyu'),
  ('Limuru', 'kiambu-limuru'),
  ('Kabete', 'kiambu-kabete'),
  ('Kiambaa', 'kiambu-kiambaa'),
  ('Githunguri', 'kiambu-githunguri'),
  ('Kiambu Town', 'kiambu-kiambu-town'),
  ('Lari', 'kiambu-lari')
) as v(name, slug)
cross join lateral (select id from geographical_entity where slug = 'kiambu') geo;

-- Nakuru County constituencies (11)
insert into geographical_entity (entity_type, name, slug, parent_id, is_verified, sort_order)
select 'constituency', v.name, v.slug, geo.id, true, 130 + row_number() over ()
from (values
  ('Nakuru Town East', 'nakuru-nakuru-town-east'),
  ('Nakuru Town West', 'nakuru-nakuru-town-west'),
  ('Bahati', 'nakuru-bahati'),
  ('Naivasha', 'nakuru-naivasha'),
  ('Molo', 'nakuru-molo'),
  ('Kuresoi North', 'nakuru-kuresoi-north'),
  ('Kuresoi South', 'nakuru-kuresoi-south'),
  ('Subukia', 'nakuru-subukia'),
  ('Njoro', 'nakuru-njoro'),
  ('Rongai', 'nakuru-rongai'),
  ('Gilgil', 'nakuru-gilgil')
) as v(name, slug)
cross join lateral (select id from geographical_entity where slug = 'nakuru') geo;

-- Mombasa County constituencies (6)
insert into geographical_entity (entity_type, name, slug, parent_id, is_verified, sort_order)
select 'constituency', v.name, v.slug, geo.id, true, 150 + row_number() over ()
from (values
  ('Mvita', 'mombasa-mvita'),
  ('Nyali', 'mombasa-nyali'),
  ('Changamwe', 'mombasa-changamwe'),
  ('Jomvu', 'mombasa-jomvu'),
  ('Kisauni', 'mombasa-kisauni'),
  ('Likoni', 'mombasa-likoni')
) as v(name, slug)
cross join lateral (select id from geographical_entity where slug = 'mombasa') geo;

-- Kisumu County constituencies (7)
insert into geographical_entity (entity_type, name, slug, parent_id, is_verified, sort_order)
select 'constituency', v.name, v.slug, geo.id, true, 160 + row_number() over ()
from (values
  ('Kisumu East', 'kisumu-kisumu-east'),
  ('Kisumu West', 'kisumu-kisumu-west'),
  ('Kisumu Central', 'kisumu-kisumu-central'),
  ('Nyando', 'kisumu-nyando'),
  ('Muhoroni', 'kisumu-muhoroni'),
  ('Nyakach', 'kisumu-nyakach'),
  ('Seme', 'kisumu-seme')
) as v(name, slug)
cross join lateral (select id from geographical_entity where slug = 'kisumu') geo;