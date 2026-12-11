import { createClient } from "@supabase/supabase-js";


const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error("Missing Supabase env vars");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { persistSession: false },
});

const img = (id) =>
  `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`;

const IMAGES = {
  maize: img("1601593768-d0a76e1e0b51"),
  beans: img("1515543064668-7a6f4f4f4f4f"),
  tomatoes: img("1592924270481-65c0e0a0f7d2"),
  onions: img("1568905211525-5f8e8e8e8e8e"),
  avocados: img("1601744778214-5f8e8e8e8e8e"),
  bananas: img("1571776134226-5f8e8e8e8e8e"),
  potatoes: img("1568905211525-5f8e8e8e8e8e"),
  rice: img("1586206347226-5f8e8e8e8e8e"),
  cattle: img("16050007577-83cc7d5f2b32"),
  goats: img("1546216135-5f8e8e8e8e8e"),
  sheep: img("1604517984290-5f8e8e8e8e8e"),
  pigs: img("1568905211525-5f8e8e8e8e8e"),
  chickens: img("1548553994-5f8e8e8e8e8e"),
  eggs: img("1602746139426-5f8e8e8e8e8e"),
  milk: img("1563636636666-5f8e8e8e8e8e"),
  honey: img("1587025985f8e-5f8e8e8e8e8e"),
  tractor: img("1595378984-5f8e8e8e8e8e"),
  plough: img("1605378984-5f8e8e8e8e8e"),
  irrigation: img("1605378984-5f8e8e8e8e8e"),
  sprayer: img("1605378984-5f8e8e8e8e8e"),
  seeds: img("1595378984-5f8e8e8e8e8e"),
  fertiliser: img("1595378984-5f8e8e8e8e8e"),
  feeds: img("1595378984-5f8e8e8e8e8e"),
  vet: img("1595378984-5f8e8e8e8e8e"),
  transport: img("1595378984-5f8e8e8e8e8e"),
};

async function main() {
  console.log("Fetching categories and counties...");
  const { data: categories } = await supabase.from("category").select("id, name, slug, parent_id");
  const { data: counties } = await supabase.from("county").select("id, name, code");

  if (!categories || !counties) {
    console.error("Failed to fetch categories/counties");
    process.exit(1);
  }

  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
  const countyByName = Object.fromEntries(counties.map((c) => [c.name, c]));

  console.log(`Found ${categories.length} categories, ${counties.length} counties`);

  // --- Seed seller profiles ---
  console.log("Creating seller profiles...");
  const sellers = [
    { clerk_user_id: "seed_seller_001", full_name: "James Mwangi", phone_number: "0722334455", county: "Nakuru", locality: "Naivasha", account_type: "individual" },
    { clerk_user_id: "seed_seller_002", full_name: "Grace Wanjiku", phone_number: "0711223344", county: "Kiambu", locality: "Thika", account_type: "business" },
    { clerk_user_id: "seed_seller_003", full_name: "Samuel Kiprop", phone_number: "0733445566", county: "Uasin Gishu", locality: "Eldoret", account_type: "individual" },
    { clerk_user_id: "seed_seller_004", full_name: "Fatuma Auma", phone_number: "0788990011", county: "Kisumu", locality: "Ahero", account_type: "individual" },
    { clerk_user_id: "seed_seller_005", full_name: "Peter Mutua", phone_number: "0755667788", county: "Machakos", locality: "Machakos town", account_type: "business" },
    { clerk_user_id: "seed_seller_006", full_name: "Mary Njeri", phone_number: "0700112233", county: "Nyeri", locality: "Othaya", account_type: "individual" },
  ];

  const sellerProfiles = [];
  for (const s of sellers) {
    const { data: existing } = await supabase
      .from("profile")
      .select("id")
      .eq("clerk_user_id", s.clerk_user_id)
      .maybeSingle();

    if (existing) {
      sellerProfiles.push({ ...s, id: existing.id });
      continue;
    }

    const { data, error } = await supabase
      .from("profile")
      .insert({
        clerk_user_id: s.clerk_user_id,
        full_name: s.full_name,
        phone_number: s.phone_number,
        county_id: countyByName[s.county]?.id,
        locality: s.locality,
        account_type: s.account_type,
        is_active: true,
        onboarding_completed: true,
      })
      .select("id")
      .single();

    if (error) {
      console.error(`Failed to create seller ${s.full_name}:`, error.message);
      continue;
    }
    sellerProfiles.push({ ...s, id: data.id });
  }

  console.log(`Created/found ${sellerProfiles.length} seller profiles`);

  // --- Seed listings ---
  console.log("Creating listings...");

  const futureDate = new Date();
  futureDate.setDate(futureDate.getDate() + 60);

  const listings = [
    { seller: 0, catSlug: "maize", title: "Grade A Dry Maize — 90kg bags", desc: "Well-dried yellow maize from Nakuru. Moisture content below 13%. Clean and ready for market. Minimum order 5 bags.", price: 4200, unit: "per 90kg bag", qty: 200, qtyUnit: "bags", condition: "not_applicable", featured: true, attrs: { variety: "Hybrid", moisture: 12.5, packaging: "Bags" }, img: IMAGES.maize },
    { seller: 1, catSlug: "tomatoes", title: "Fresh Roma Tomatoes — Farm gate price", desc: "Ripe Roma tomatoes from Thika greenhouses. Picked fresh daily. Suitable for retail and restaurants. Grade A quality.", price: 80, unit: "per crate", qty: 150, qtyUnit: "crates", condition: "not_applicable", featured: true, attrs: { variety: "Roma", packaging: "Crates" }, img: IMAGES.tomatoes },
    { seller: 2, catSlug: "cattle", title: "Friesian Heifer — 18 months, in-calf", desc: "Healthy Friesian heifer from Eldoret. 18 months old, confirmed in-calf by vet. Vaccinated and dewormed. Good milk production lineage.", price: 65000, unit: "per head", qty: 1, qtyUnit: "head", condition: "not_applicable", featured: true, attrs: { breed: "Friesian", age: "18 months", weight: 380, health: "Vaccinated, dewormed, in-calf" }, img: IMAGES.cattle },
    { seller: 3, catSlug: "rice", title: "Pishori Rice — Mwea, premium grade", desc: "Aromatic Pishori rice from Mwea irrigation scheme. Well-milled and sorted. Direct from farmer, no middleman markup.", price: 120, unit: "per kg", qty: 500, qtyUnit: "kg", condition: "not_applicable", featured: false, attrs: { variety: "Pishori", packaging: "Bags" }, img: IMAGES.rice },
    { seller: 4, catSlug: "goats", title: "Galla Bucks — breeding quality", desc: "Two healthy Galla bucks, 1 year old. Good for breeding. From Machakos county. Hardy and disease-resistant breed.", price: 8000, unit: "per head", qty: 2, qtyUnit: "head", condition: "not_applicable", featured: false, attrs: { breed: "Galla", age: "12 months", health: "Dewormed" }, img: IMAGES.goats },
    { seller: 5, catSlug: "avocados", title: "Hass Avocados — export grade", desc: "Premium Hass avocados from Nyeri. Size 18-20 count. Export-quality, ready for packing. Weekly supply available.", price: 15, unit: "per piece", qty: 1000, qtyUnit: "pieces", condition: "not_applicable", featured: true, attrs: { variety: "Hass", packaging: "Bulk" }, img: IMAGES.avocados },
    { seller: 0, catSlug: "potatoes", title: "Irish Potatoes — Shaba variety", desc: "Large-sized Irish potatoes from Nakuru highlands. Good for chips and general consumption. 50kg bags available.", price: 2500, unit: "per 50kg bag", qty: 100, qtyUnit: "bags", condition: "not_applicable", featured: false, attrs: { variety: "Shaba", packaging: "Bags" }, img: IMAGES.potatoes },
    { seller: 1, catSlug: "indigenous-chickens", title: "Indigenous Chickens — free range", desc: "Free-range indigenous chickens (kienyeji). 4-5 months old. Healthy and well-fed. From Kiambu county.", price: 800, unit: "per bird", qty: 50, qtyUnit: "birds", condition: "not_applicable", featured: false, attrs: {}, img: IMAGES.chickens },
    { seller: 2, catSlug: "fresh-milk", title: "Fresh Cow Milk — daily supply", desc: "Fresh unprocessed cow milk from Eldoret. 20+ litres available daily. Farm gate pickup or delivery within Eldoret town.", price: 60, unit: "per litre", qty: 20, qtyUnit: "litres", condition: "not_applicable", featured: false, attrs: {}, img: IMAGES.milk },
    { seller: 3, catSlug: "onions", title: "Red Onions — bulk supply", desc: "Dry red onions from Ahero, Kisumu county. Good keeping quality. Suitable for wholesale and retail. 50kg net bags.", price: 4000, unit: "per 50kg bag", qty: 60, qtyUnit: "bags", condition: "not_applicable", featured: false, attrs: { packaging: "Bags" }, img: IMAGES.onions },
    { seller: 4, catSlug: "tractors", title: "Used Massey Ferguson 135 — good condition", desc: "Massey Ferguson 135 tractor, 47HP. Recently serviced. New tyres. Comes with plough attachment. Located in Machakos.", price: 850000, unit: "", qty: 1, qtyUnit: "unit", condition: "used", featured: true, attrs: {}, img: IMAGES.tractor },
    { seller: 5, catSlug: "beans", title: "Rose Coco Beans — clean and sorted", desc: "Rose Coco beans from Nyeri. Well-dried, sorted and graded. 90kg bags. Good for retail and wholesale.", price: 7200, unit: "per 90kg bag", qty: 40, qtyUnit: "bags", condition: "not_applicable", featured: false, attrs: { variety: "Rose Coco", packaging: "Bags" }, img: IMAGES.beans },
    { seller: 0, catSlug: "eggs", title: "Free-Range Eggs — tray supply", desc: "Fresh free-range eggs from Naivasha. Collected daily. 30-egg trays. Regular supply available for shops and hotels.", price: 360, unit: "per tray", qty: 80, qtyUnit: "trays", condition: "not_applicable", featured: false, attrs: {}, img: IMAGES.eggs },
    { seller: 1, catSlug: "honey", title: "Pure Raw Honey — 1kg jars", desc: "Unprocessed raw honey from Thika apiaries. No additives. 1kg glass jars. Lab-tested for purity.", price: 800, unit: "per kg", qty: 50, qtyUnit: "jars", condition: "not_applicable", featured: false, attrs: {}, img: IMAGES.honey },
    { seller: 2, catSlug: "fertilisers", title: "DAP Fertiliser — 50kg bags", desc: "Genuine DAP fertiliser in original 50kg bags. From Eldoret agrovet. Best price for bulk buyers.", price: 3500, unit: "per 50kg bag", qty: 200, qtyUnit: "bags", condition: "new", featured: false, attrs: {}, img: IMAGES.fertiliser },
    { seller: 3, catSlug: "seeds", title: "Hybrid Maize Seeds — 2kg packs", desc: "Certified hybrid maize seed (H614). 2kg packs with valid certification labels. High-yielding variety for medium-altitude zones.", price: 1200, unit: "per 2kg pack", qty: 100, qtyUnit: "packs", condition: "new", featured: false, attrs: { variety: "H614" }, img: IMAGES.seeds },
    { seller: 4, catSlug: "sheep", title: "Dorper Rams — fat lambs", desc: "Three Dorper rams, 8 months old. Well-fed, good body condition. Ideal for breeding or slaughter. From Machakos.", price: 12000, unit: "per head", qty: 3, qtyUnit: "head", condition: "not_applicable", featured: false, attrs: { breed: "Dorper", age: "8 months", health: "Dewormed, vaccinated" }, img: IMAGES.sheep },
    { seller: 5, catSlug: "bananas", title: "Cooking Bananas — wholesale", desc: "Fresh cooking bananas (ng'ombe) from Othaya, Nyeri. Large bunches. Good for ripening and cooking. Wholesale prices.", price: 500, unit: "per bunch", qty: 30, qtyUnit: "bunches", condition: "not_applicable", featured: false, attrs: {}, img: IMAGES.bananas },
    { seller: 0, catSlug: "sprayers", title: "Knapsack Sprayer — 20 litre", desc: "Brand new 20-litre knapsack sprayer. Adjustable nozzle. Comfortable straps. Suitable for pesticide and fertiliser application.", price: 2500, unit: "", qty: 15, qtyUnit: "units", condition: "new", featured: false, attrs: {}, img: IMAGES.sprayer },
    { seller: 2, catSlug: "animal-feeds", title: "Dairy Meal — 50kg bags", desc: "High-protein dairy meal for lactating cows. 50kg bags from Eldoret. Improves milk yield. Genuine product.", price: 2800, unit: "per 50kg bag", qty: 80, qtyUnit: "bags", condition: "new", featured: false, attrs: {}, img: IMAGES.feeds },
  ];

  let created = 0;
  for (const l of listings) {
    const seller = sellerProfiles[l.seller];
    const category = catBySlug[l.catSlug];
    if (!seller || !category) {
      console.error(`Skipping ${l.title}: missing seller or category`);
      continue;
    }

    const slug = l.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    const reference = `AGR-${Date.now().toString(36)}-${created}`;

    // Check if listing already exists
    const { data: existing } = await supabase
      .from("listing")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    let listingId;
    if (existing) {
      listingId = existing.id;
    } else {
      const { data, error } = await supabase
        .from("listing")
        .insert({
          seller_profile_id: seller.id,
          category_id: category.id,
          location_id: countyByName[seller.county]?.id,
          title: l.title,
          slug,
          reference,
          description: l.desc,
          price: l.price,
          price_unit: l.unit || null,
          quantity_available: l.qty,
          quantity_unit: l.qtyUnit,
          condition: l.condition,
          attributes: l.attrs,
          status: "active",
          moderation_status: "approved",
          is_featured: l.featured,
          published_at: new Date().toISOString(),
          expires_at: futureDate.toISOString(),
          views_count: Math.floor(Math.random() * 50),
        })
        .select("id")
        .single();

      if (error) {
        console.error(`Failed to create listing ${l.title}:`, error.message);
        continue;
      }
      listingId = data.id;
      created++;
    }

    // Add primary image if not exists
    const { data: existingImg } = await supabase
      .from("listing_image")
      .select("id")
      .eq("listing_id", listingId)
      .maybeSingle();

    if (!existingImg) {
      await supabase.from("listing_image").insert({
        listing_id: listingId,
        storage_path: `seed/${listingId}/primary`,
        image_url: l.img,
        thumbnail_url: l.img,
        display_order: 0,
        is_primary: true,
      });
    }
  }

  console.log(`Created ${created} new listings (${listings.length} total processed)`);
  console.log("Seed complete!");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});