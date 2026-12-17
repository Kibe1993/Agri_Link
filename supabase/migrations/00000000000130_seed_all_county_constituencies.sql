-- Seed constituencies for all 47 counties (5 already done in migration 48)
-- Adds constituencies for the remaining 42 counties so the cascading
-- location dropdown works for every county in the onboarding form.

INSERT INTO geographical_entity (entity_type, name, slug, parent_id, is_verified, sort_order)
SELECT 'constituency', v.name, v.slug, geo.id, true, v.sort_order
FROM (VALUES
  -- Kwale (4)
  ('Matuga', 'kwale-matuga', 200),
  ('Kinango', 'kwale-kinango', 201),
  ('Lunga Lunga', 'kwale-lunga-lunga', 202),
  ('Msambweni', 'kwale-msambweni', 203),
  -- Kilifi (7)
  ('Kilifi North', 'kilifi-north', 210),
  ('Kilifi South', 'kilifi-south', 211),
  ('Ganze', 'kilifi-ganze', 212),
  ('Kaloleni', 'kilifi-kaloleni', 213),
  ('Malindi', 'kilifi-malindi', 214),
  ('Magarini', 'kilifi-magarini', 215),
  ('Rabai', 'kilifi-rabai', 216),
  -- Tana River (3)
  ('Garsen', 'tana-river-garsen', 220),
  ('Galole', 'tana-river-galole', 221),
  ('Bura', 'tana-river-bura', 222),
  -- Lamu (2)
  ('Lamu East', 'lamu-east', 230),
  ('Lamu West', 'lamu-west', 231),
  -- Taita-Taveta (4)
  ('Taveta', 'taita-taveta-taveta', 240),
  ('Wundanyi', 'taita-taveta-wundanyi', 241),
  ('Mwatate', 'taita-taveta-mwatate', 242),
  ('Voi', 'taita-taveta-voi', 243),
  -- Garissa (6)
  ('Garissa Township', 'garissa-township', 250),
  ('Garissa County', 'garissa-county', 251),
  ('Balambala', 'garissa-balambala', 252),
  ('Fafi', 'garissa-fafi', 253),
  ('Ijara', 'garissa-ijara', 254),
  ('Dadaab', 'garissa-dadaab', 255),
  -- Wajir (6)
  ('Wajir North', 'wajir-north', 260),
  ('Wajir West', 'wajir-west', 261),
  ('Wajir East', 'wajir-east', 262),
  ('Wajir South', 'wajir-south', 263),
  ('Eldas', 'wajir-eldas', 264),
  ('Tarbaj', 'wajir-tarbaj', 265),
  -- Mandera (6)
  ('Mandera North', 'mandera-north', 270),
  ('Mandera West', 'mandera-west', 271),
  ('Mandera East', 'mandera-east', 272),
  ('Mandera South', 'mandera-south', 273),
  ('Mandera Central', 'mandera-central', 274),
  ('Banisa', 'mandera-banisa', 275),
  -- Marsabit (4)
  ('Marsabit', 'marsabit-marsabit', 280),
  ('North Horr', 'marsabit-north-horr', 281),
  ('Saku', 'marsabit-saku', 282),
  ('Laisamis', 'marsabit-laisamis', 283),
  -- Isiolo (2)
  ('Isiolo North', 'isiolo-north', 290),
  ('Isiolo South', 'isiolo-south', 291),
  -- Meru (9)
  ('Igembe North', 'meru-igembe-north', 300),
  ('Igembe South', 'meru-igembe-south', 301),
  ('Tigania West', 'meru-tigania-west', 302),
  ('Tigania East', 'meru-tigania-east', 303),
  ('North Imenti', 'meru-north-imenti', 304),
  ('Central Imenti', 'meru-central-imenti', 305),
  ('South Imenti', 'meru-south-imenti', 306),
  ('Buuri', 'meru-buuri', 307),
  ('Igoji', 'meru-igoji', 308),
  -- Tharaka-Nithi (2)
  ('Tharaka', 'tharaka-nithi-tharaka', 310),
  ('Maara', 'tharaka-nithi-maara', 311),
  -- Embu (4)
  ('Manyatta', 'embu-manyatta', 320),
  ('Runyenjes', 'embu-runyenjes', 321),
  ('Mbeere North', 'embu-mbeere-north', 322),
  ('Mbeere South', 'embu-mbeere-south', 323),
  -- Kitui (8)
  ('Mwingi North', 'kitui-mwingi-north', 330),
  ('Mwingi West', 'kitui-mwingi-west', 331),
  ('Mwingi Central', 'kitui-mwingi-central', 332),
  ('Kitui East', 'kitui-east', 333),
  ('Kitui Rural', 'kitui-rural', 334),
  ('Kitui Central', 'kitui-central', 335),
  ('Kitui West', 'kitui-west', 336),
  ('Kitui South', 'kitui-south', 337),
  -- Machakos (8)
  ('Machakos Town', 'machakos-town', 340),
  ('Mavoko', 'machakos-mavoko', 341),
  ('Kathwana', 'machakos-kathwana', 342),
  ('Matungulu', 'machakos-matungulu', 343),
  ('Yatta', 'machakos-yatta', 344),
  ('Kangundo', 'machakos-kangundo', 345),
  ('Mwala', 'machakos-mwala', 346),
  ('Kilome', 'machakos-kilome', 347),
  -- Makueni (6)
  ('Makueni', 'makueni-makueni', 350),
  ('Kaiti', 'makueni-kaiti', 351),
  ('Kibwezi East', 'makueni-kibwezi-east', 352),
  ('Kibwezi West', 'makueni-kibwezi-west', 353),
  ('Kilome', 'makueni-kilome', 354),
  ('Mbooni', 'makueni-mbooni', 355),
  -- Kajiado (5)
  ('Kajiado North', 'kajiado-north', 360),
  ('Kajiado Central', 'kajiado-central', 361),
  ('Kajiado South', 'kajiado-south-const', 362),
  ('Kajiado West', 'kajiado-west', 363),
  ('Kajiado East', 'kajiado-east', 364),
  -- Muranga (7)
  ('Mathioya', 'muranga-mathioya', 370),
  ('Kiharu', 'muranga-kiharu', 371),
  ('Kangema', 'muranga-kangema', 372),
  ('Mathare', 'muranga-mathare', 373),
  ('Kigumo', 'muranga-kigumo', 374),
  ('Gatanga', 'muranga-gatanga', 375),
  ('Maragwa', 'muranga-maragwa', 376),
  -- Nyeri (6)
  ('Tetu', 'nyeri-tetu', 380),
  ('Othaya', 'nyeri-othaya', 381),
  ('Nyeri Town', 'nyeri-town', 382),
  ('Mukurweini', 'nyeri-mukurweini', 383),
  ('Mathira', 'nyeri-mathira', 384),
  ('Kieni', 'nyeri-kieni', 385),
  -- Kirinyaga (4)
  ('Kirinyaga Central', 'kirinyaga-central', 390),
  ('Kirinyaga East', 'kirinyaga-east', 391),
  ('Kirinyaga West', 'kirinyaga-west', 392),
  ('Mwea', 'kirinyaga-mwea', 393),
  -- Laikipia (3)
  ('Laikipia East', 'laikipia-east', 400),
  ('Laikipia West', 'laikipia-west', 401),
  ('Laikipia North', 'laikipia-north', 402),
  -- Nyandarua (5)
  ('Kinangop', 'nyandarua-kinangop', 410),
  ('Kipipiri', 'nyandarua-kipipiri', 411),
  ('Ol Kalou', 'nyandarua-ol-kalou', 412),
  ('Ol Jorok', 'nyandarua-ol-jorok', 413),
  ('Ndaragwa', 'nyandarua-ndaragwa', 414),
  -- Baringo (6)
  ('Baringo North', 'baringo-north', 420),
  ('Baringo Central', 'baringo-central', 421),
  ('Baringo South', 'baringo-south', 422),
  ('Eldama Ravine', 'baringo-eldama-ravine', 423),
  ('Mogotio', 'baringo-mogotio', 424),
  ('Tiaty', 'baringo-tiaty', 425),
  -- West Pokot (4)
  ('Sigor', 'west-pokot-sigor', 430),
  ('Pokot South', 'west-pokot-south', 431),
  ('Kapenguria', 'west-pokot-kapenguria', 432),
  ('North Pokot', 'west-pokot-north', 433),
  -- Samburu (3)
  ('Samburu North', 'samburu-north', 440),
  ('Samburu Central', 'samburu-central', 441),
  ('Samburu East', 'samburu-east', 442),
  -- Trans Nzoia (5)
  ('Kwanza', 'trans-nzoia-kwanza', 450),
  ('Trans Nzoia East', 'trans-nzoia-east', 451),
  ('Trans Nzoia West', 'trans-nzoia-west', 452),
  ('Cherangany', 'trans-nzoia-cherangany', 453),
  ('Saboti', 'trans-nzoia-saboti', 454),
  -- Uasin Gishu (6)
  ('Ainabkoi', 'uasin-gishu-ainabkoi', 460),
  ('Kesses', 'uasin-gishu-kesses', 461),
  ('Turbo', 'uasin-gishu-turbo', 462),
  ('Moiben', 'uasin-gishu-moiben', 463),
  ('Kapseret', 'uasin-gishu-kapseret', 464),
  ('Soy', 'uasin-gishu-soy', 465),
  -- Elgeyo-Marakwet (4)
  ('Keiyo North', 'elgeyo-marakwet-keiyo-north', 470),
  ('Keiyo South', 'elgeyo-marakwet-keiyo-south', 471),
  ('Marakwet East', 'elgeyo-marakwet-marakwet-east', 472),
  ('Marakwet West', 'elgeyo-marakwet-marakwet-west', 473),
  -- Nandi (5)
  ('Mosop', 'nandi-mosop', 480),
  ('Nandi Hills', 'nandi-hills', 481),
  ('Aldai', 'nandi-aldai', 482),
  ('Emgwen', 'nandi-emgwen', 483),
  ('Chesumei', 'nandi-chesumei', 484),
  -- Bomet (5)
  ('Bomet Central', 'bomet-central', 490),
  ('Bomet East', 'bomet-east', 491),
  ('Bomet West', 'bomet-west', 492),
  ('Chepalungu', 'bomet-chepalungu', 493),
  ('Sotik', 'bomet-sotik', 494),
  -- Kericho (6)
  ('Kipkelion East', 'kericho-kipkelion-east', 500),
  ('Kipkelion West', 'kericho-kipkelion-west', 501),
  ('Ainamoi', 'kericho-ainamoi', 502),
  ('Buret', 'kericho-buret', 503),
  ('Belgut', 'kericho-belgut', 504),
  ('Sigowet', 'kericho-sigowet', 505),
  -- Kakamega (12)
  ('Lugari', 'kakamega-lugari', 510),
  ('Likuyi', 'kakamega-likuyi', 511),
  ('Malava', 'kakamega-malava', 512),
  ('Kabras', 'kakamega-kabras', 513),
  ('Matungu', 'kakamega-matungu', 514),
  ('Navakholo', 'kakamega-navakholo', 515),
  ('Lurambi', 'kakamega-lurambi', 516),
  ('Shinyalu', 'kakamega-shinyalu', 517),
  ('Ikolomani', 'kakamega-ikolomani', 518),
  ('Khwisero', 'kakamega-khwisero', 519),
  ('Butere', 'kakamega-butere', 520),
  ('Mumias', 'kakamega-mumias', 521),
  -- Vihiga (5)
  ('Vihiga', 'vihiga-vihiga', 530),
  ('Sabatia', 'vihiga-sabatia', 531),
  ('Luanda', 'vihiga-luanda', 532),
  ('Emuhaya', 'vihiga-emuhaya', 533),
  ('Hamisi', 'vihiga-hamisi', 534),
  -- Bungoma (9)
  ('Mt Elgon', 'bungoma-mt-elgon', 540),
  ('Kanduyi', 'bungoma-kanduyi', 541),
  ('Kabuchai', 'bungoma-kabuchai', 542),
  ('Bumula', 'bungoma-bumula', 543),
  ('Webuye East', 'bungoma-webuye-east', 544),
  ('Webuye West', 'bungoma-webuye-west', 545),
  ('Kimilili', 'bungoma-kimilili', 546),
  ('Sirisia', 'bungoma-sirisia', 547),
  ('Tongaren', 'bungoma-tongaren', 548),
  -- Busia (7)
  ('Teso North', 'busia-teso-north', 550),
  ('Teso South', 'busia-teso-south', 551),
  ('Nambale', 'busia-nambale', 552),
  ('Matayos', 'busia-matayos', 553),
  ('Butula', 'busia-butula', 554),
  ('Funyula', 'busia-funyula', 555),
  ('Budalangi', 'busia-budalangi', 556),
  -- Siaya (6)
  ('Alego Usonga', 'siaya-alego-usonga', 560),
  ('Gem', 'siaya-gem', 561),
  ('Bondo', 'siaya-bondo', 562),
  ('Rarieda', 'siaya-rarieda', 563),
  ('Ugenya', 'siaya-ugenya', 564),
  ('Ugunja', 'siaya-ugunja', 565),
  -- Homa Bay (8)
  ('Kasipul', 'homa-bay-kasipul', 570),
  ('Mbita', 'homa-bay-mbita', 571),
  ('Ndhiwa', 'homa-bay-ndhiwa', 572),
  ('Rangwe', 'homa-bay-rangwe', 573),
  ('Homa Bay Town', 'homa-bay-town', 574),
  ('Rachuonyo North', 'homa-bay-rachuonyo-north', 575),
  ('Rachuonyo East', 'homa-bay-rachuonyo-east', 576),
  ('Gwasi', 'homa-bay-gwasi', 577),
  -- Migori (8)
  ('Rongo', 'migori-rongo', 580),
  ('Awendo', 'migori-awendo', 581),
  ('Suna East', 'migori-suna-east', 582),
  ('Suna West', 'migori-suna-west', 583),
  ('Uriri', 'migori-uriri', 584),
  ('Nyatike', 'migori-nyatike', 585),
  ('Kuria East', 'migori-kuria-east', 586),
  ('Kuria West', 'migori-kuria-west', 587),
  -- Kisii (9)
  ('Bomachoge Borabu', 'kisii-bomachoge-borabu', 590),
  ('Bomachoge Chache', 'kisii-bomachoge-chache', 591),
  ('Bobasi', 'kisii-bobasi', 592),
  ('Bonyangore', 'kisii-bonyangore', 593),
  ('Kitutu Chache North', 'kisii-kitutu-chache-north', 594),
  ('Kitutu Chache South', 'kisii-kitutu-chache-south', 595),
  ('Nyaribari Masaba', 'kisii-nyaribari-masaba', 596),
  ('Nyaribari Chache', 'kisii-nyaribari-chache', 597),
  ('South Mugirango', 'kisii-south-mugirango', 598),
  -- Nyamira (4)
  ('Kitutu Masaba', 'nyamira-kitutu-masaba', 600),
  ('West Mugirango', 'nyamira-west-mugirango', 601),
  ('Borabu', 'nyamira-borabu', 602),
  ('North Mugirango', 'nyamira-north-mugirango', 603),
  -- Narok (6)
  ('Kilgoris', 'narok-kilgoris', 610),
  ('Emurua Dikir', 'narok-emurua-dikir', 611),
  ('Narok North', 'narok-north', 612),
  ('Narok South', 'narok-south', 613),
  ('Narok East', 'narok-east', 614),
  ('Narok West', 'narok-west', 615),
  -- Kajiado South (as county — 2 constituencies)
  ('Kajiado South Central', 'kajiado-south-central', 620),
  ('Loitokitok', 'kajiado-south-loitokitok', 621)
) AS v(name, slug, sort_order)
CROSS JOIN LATERAL (
  SELECT id FROM geographical_entity
  WHERE slug = CASE
    WHEN v.slug LIKE 'kwale-%' THEN 'kwale'
    WHEN v.slug LIKE 'kilifi-%' THEN 'kilifi'
    WHEN v.slug LIKE 'tana-river-%' THEN 'tana-river'
    WHEN v.slug LIKE 'lamu-%' THEN 'lamu'
    WHEN v.slug LIKE 'taita-taveta-%' THEN 'taita-taveta'
    WHEN v.slug LIKE 'garissa-%' THEN 'garissa'
    WHEN v.slug LIKE 'wajir-%' THEN 'wajir'
    WHEN v.slug LIKE 'mandera-%' THEN 'mandera'
    WHEN v.slug LIKE 'marsabit-%' THEN 'marsabit'
    WHEN v.slug LIKE 'isiolo-%' THEN 'isiolo'
    WHEN v.slug LIKE 'meru-%' THEN 'meru'
    WHEN v.slug LIKE 'tharaka-nithi-%' THEN 'tharaka-nithi'
    WHEN v.slug LIKE 'embu-%' THEN 'embu'
    WHEN v.slug LIKE 'kitui-%' THEN 'kitui'
    WHEN v.slug LIKE 'machakos-%' THEN 'machakos'
    WHEN v.slug LIKE 'makueni-%' THEN 'makueni'
    WHEN v.slug LIKE 'kajiado-north%' OR v.slug LIKE 'kajiado-central%' OR v.slug LIKE 'kajiado-south-const%' OR v.slug LIKE 'kajiado-west%' OR v.slug LIKE 'kajiado-east%' THEN 'kajiado'
    WHEN v.slug LIKE 'muranga-%' THEN 'muranga'
    WHEN v.slug LIKE 'nyeri-%' THEN 'nyeri'
    WHEN v.slug LIKE 'kirinyaga-%' THEN 'kirinyaga'
    WHEN v.slug LIKE 'laikipia-%' THEN 'laikipia'
    WHEN v.slug LIKE 'nyandarua-%' THEN 'nyandarua'
    WHEN v.slug LIKE 'baringo-%' THEN 'baringo'
    WHEN v.slug LIKE 'west-pokot-%' THEN 'west-pokot'
    WHEN v.slug LIKE 'samburu-%' THEN 'samburu'
    WHEN v.slug LIKE 'trans-nzoia-%' THEN 'trans-nzoia'
    WHEN v.slug LIKE 'uasin-gishu-%' THEN 'uasin-gishu'
    WHEN v.slug LIKE 'elgeyo-marakwet-%' THEN 'elgeyo-marakwet'
    WHEN v.slug LIKE 'nandi-%' THEN 'nandi'
    WHEN v.slug LIKE 'bomet-%' THEN 'bomet'
    WHEN v.slug LIKE 'kericho-%' THEN 'kericho'
    WHEN v.slug LIKE 'kakamega-%' THEN 'kakamega'
    WHEN v.slug LIKE 'vihiga-%' THEN 'vihiga'
    WHEN v.slug LIKE 'bungoma-%' THEN 'bungoma'
    WHEN v.slug LIKE 'busia-%' THEN 'busia'
    WHEN v.slug LIKE 'siaya-%' THEN 'siaya'
    WHEN v.slug LIKE 'homa-bay-%' THEN 'homa-bay'
    WHEN v.slug LIKE 'migori-%' THEN 'migori'
    WHEN v.slug LIKE 'kisii-%' THEN 'kisii'
    WHEN v.slug LIKE 'nyamira-%' THEN 'nyamira'
    WHEN v.slug LIKE 'narok-%' THEN 'narok'
    WHEN v.slug LIKE 'kajiado-south-%' THEN 'kajiado-south'
  END
) geo;