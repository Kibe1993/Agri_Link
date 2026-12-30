/**
 * Agrilink Synthetic Data Generator for Load Testing Simulation
 *
 * Generates synthetic profiles, listings, credits, comments, reactions, and favourites
 * directly in Supabase via the REST API (service role key bypasses RLS).
 *
 * Usage: node scripts/generate-simulation-data.mjs
 *
 * All synthetic records are identifiable by:
 *   - email pattern: sim-{n}@agrilink-test.dev
 *   - clerk_user_id prefix: "sim-"
 *   - username prefix: "sim_user_"
 *   - listing title prefix: "[SIM] "
 */

import { randomUUID } from "node:crypto";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabaseHeaders = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

async function supabaseSelect(table, columns = "*", filters = {}) {
  const params = new URLSearchParams({ select: columns });
  for (const [k, v] of Object.entries(filters)) {
    params.set(k, v);
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, {
    headers: supabaseHeaders,
  });
  if (!res.ok) throw new Error(`SELECT ${table} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function supabaseInsert(table, rows) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
    method: "POST",
    headers: { ...supabaseHeaders, Prefer: "return=representation,resolution=ignore-duplicates" },
    body: JSON.stringify(rows),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`INSERT ${table} failed: ${res.status} ${text.substring(0, 500)}`);
  }
  return res.json();
}

async function supabaseRpc(fn, params) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: supabaseHeaders,
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`RPC ${fn} failed: ${res.status} ${text.substring(0, 500)}`);
  }
  return res.json();
}

// ─── Data pools ───────────────────────────────────────────────────────────────

const KENYAN_COUNTIES = [
  "Nairobi", "Kiambu", "Nakuru", "Nyeri", "Meru", "Kakamega", "Bungoma",
  "Uasin Gishu", "Narok", "Kajiado", "Machakos", "Makueni", "Kisumu", "Kisii",
  "Homa Bay", "Migori", "Trans Nzoia", "West Pokot", "Baringo", "Laikipia",
  "Samburu", "Turkana", "Marsabit", "Isiolo", "Garissa", "Wajir", "Mandera",
  "Tana River", "Lamu", "Taita Taveta", "Kwale", "Kilifi", "Embu", "Tharaka",
  "Kitui", "Nyandarua", "Murang'a", "Kirinyaga", "Nandi", "Elgeyo Marakwet",
  "Uasin Gishu", "Vihiga", "Siaya", "Busia", "Keiyo", "Kericho", "Bomet",
];

const PRODUCE_TITLES = [
  "Fresh Tomatoes", "Organic Kale (Sukuma Wiki)", "Premium Maize", "Avocado Hass",
  "Sweet Potatoes", "Red Onions", "Irish Potatoes", "Cabbage Heads",
  "Green Beans", "Carrots", "Watermelon", "Pineapples", "Mangoes",
  "Passion Fruit", "Bananas", "Oranges", "Pawpaw", "Strawberries",
  "Spinach", "Lettuce", "Capsicum", "Chilli Habanero", "Garlic Bulbs",
  "Ginger Root", "Sugarcane", "Coffee Cherries", "Tea Leaves", "Pyrethrum",
  "Sorghum", "Millet", "Green Grams", "Cowpeas", "Pigeon Peas",
  "Groundnuts", "Soybeans", "Sunflower Seeds", "Sesame Seeds", "Cotton",
];

const LIVESTOCK_TITLES = [
  "Dairy Cow Friesian", "Bull for Breeding", "Goat Boer Buck", "Dairy Goat",
  "Sheep Dorper", "Layer Chickens", "Broiler Chicks", "Kienyeji Chicken",
  "Turkey Hen", "Duck Muscovy", "Rabbit Doe", "Pig Sow",
  "Calf Heifer", "Oxen Pair", "Bee Hives Langstroth", "Fish Fingerlings Tilapia",
];

const PRODUCTS_TITLES = [
  "NPK Fertilizer 50kg", "DAP Fertilizer 50kg", "CAN Fertilizer 25kg",
  "Maize Seeds Hybrid", "Bean Seeds Certified", "Sprayer Knapsack 20L",
  "Hoe Farm Tool", "Panga Machete", "Slasher", "Wheelbarrow",
  "Water Pump 2HP", "Drip Irrigation Kit", "Plastic Mulch Roll",
  "Animal Feed Layers Mash", "Cattle Mineral Lick", "Poultry Vaccine",
  "Tractor Hire Per Acre", "Soil Testing Kit", "PH Meter Digital",
];

const SERVICES_TITLES = [
  "Veterinary Services", "Farm Consultoria", "Tractor Ploughing Service",
  "Produce Transport", "Cold Storage Rental", "Soil Analysis Lab",
  "Pest Control Service", "Irrigation Installation", "Greenhouse Construction",
  "Animal Breeding AI", "Crop Spraying Service", "Harvesting Labour",
  "Post-Harvest Handling", "Grain Milling Service", "Egg Incubation Service",
];

const INSTITUTIONAL_TITLES = [
  "Agricultural Loan Facility", "Crop Insurance Cover", "Farm Equipment Financing",
  "Input Subsidy Programme", "Market Linkage Service", "Extension Training",
];

const PRICE_UNITS = ["per kg", "per bag", "per bunch", "per crate", "per piece", "per acre", "per litre", "per tonne", "per head", "per month"];
const CONDITIONS = ["new", "used", "not_applicable"];
const PRICE_TYPES = ["fixed", "quote"];

const POSTING_ACTIVITIES = [
  "sell_produce", "sell_livestock", "advertise_inputs", "advertise_equipment",
  "offer_service", "publish_institutional_offering", "start_discussion", "other",
];

const MARKETPLACE_CATEGORIES = [
  ["sell_produce"], ["sell_livestock"], ["advertise_inputs", "advertise_equipment"],
  ["offer_service"], ["publish_institutional_offering"],
];

const FIRST_NAMES = ["James", "Mary", "John", "Grace", "Peter", "Sarah", "David", "Ruth", "Paul", "Esther", "Daniel", "Jane", "Samuel", "Martha", "Joseph", "Rose", "Michael", "Ann", "Stephen", "Faith", "Brian", "Joy", "Kevin", "Mercy", "Eric", "Nancy", "Felix", "Lucy", "George", "Dorothy"];
const LAST_NAMES = ["Kamau", "Wanjiru", "Otieno", "Achieng", "Mwangi", "Njeri", "Kibet", "Chebet", "Omondi", "Akinyi", "Mutua", "Mwende", "Kiprop", "Jepkorir", "Njoroge", "Wangari", "Barasa", "Nabwire", "Cheruiyot", "Koech", "Maina", "Wambui", "Ochieng", "Adhiambo", "Kithi", "Mwende", "Wafula", "Nekesa", "Kariuki", "Nyambura"];

function randomChoice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randomPrice() { return Math.round(randomInt(100, 150000) / 10) * 10; }

// ─── Main generation ──────────────────────────────────────────────────────────

async function main() {
  const NUM_PROFILES = 1000;
  const NUM_LISTINGS = 10000;
  const BATCH_SIZE = 200;

  console.log("=== Agrilink Synthetic Data Generator ===");
  console.log(`Target: ${NUM_PROFILES} profiles, ${NUM_LISTINGS} listings`);
  console.log();

  // 1. Fetch reference data (counties)
  console.log("Fetching counties...");
  const counties = await supabaseSelect("county", "id,name");
  console.log(`  Found ${counties.length} counties`);

  // Fetch categories
  console.log("Fetching categories...");
  const categories = await supabaseSelect("category", "id,name,slug", { is_active: "eq.true" });
  console.log(`  Found ${categories.length} categories`);

  // Fetch commercial brackets
  console.log("Fetching pricing brackets...");
  const brackets = await supabaseSelect("commercial_pricing_bracket", "id,name");
  console.log(`  Found ${brackets.length} brackets`);

  // 2. Check for existing sim profiles (resumability)
  console.log("Checking for existing sim profiles...");
  const existingProfiles = await supabaseSelect("profile", "id,clerk_user_id", {
    clerk_user_id: "like.sim-%",
  });
  console.log(`  Found ${existingProfiles.length} existing sim profiles`);

  // Generate profiles (only insert new ones)
  console.log(`\nGenerating ${NUM_PROFILES} synthetic profiles...`);
  const profiles = [];
  for (let i = 1; i <= NUM_PROFILES; i++) {
    const firstName = randomChoice(FIRST_NAMES);
    const lastName = randomChoice(LAST_NAMES);
    const fullName = `${firstName} ${lastName}`;
    const county = randomChoice(counties);
    const cats = randomChoice(MARKETPLACE_CATEGORIES);

    profiles.push({
      id: randomUUID(),
      clerk_user_id: `sim-${i}`,
      email: `sim-${i}@agrilink-test.dev`,
      full_name: fullName,
      username: `sim_user_${i}`,
      phone_number: `+2547${randomInt(10000000, 99999999)}`,
      county_id: county.id,
      account_type: randomChoice(["individual", "business", "service_provider"]),
      is_active: true,
      onboarding_completed: true,
      profile_completed: true,
      first_listing_onboarding_completed: true,
      marketplace_participation_categories: cats,
      created_at: new Date(Date.now() - randomInt(1, 90) * 86400000).toISOString(),
    });
  }

  // Only insert profiles that don't already exist
  const existingIds = new Set(existingProfiles.map((p) => p.clerk_user_id));
  const newProfiles = profiles.filter((p) => !existingIds.has(p.clerk_user_id));

  if (newProfiles.length > 0) {
    console.log(`  Inserting ${newProfiles.length} new profiles...`);
    for (let i = 0; i < newProfiles.length; i += BATCH_SIZE) {
      const batch = newProfiles.slice(i, i + BATCH_SIZE);
      await supabaseInsert("profile", batch);
      process.stdout.write(`\r  Profiles: ${Math.min(i + BATCH_SIZE, newProfiles.length)}/${newProfiles.length}`);
    }
    console.log(" ✓");
  } else {
    console.log("  All profiles already exist ✓");
  }

  // Fetch actual profile IDs from DB
  console.log("  Fetching actual profile IDs from DB...");
  const dbProfiles = await supabaseSelect("profile", "id,clerk_user_id", {
    clerk_user_id: "like.sim-%",
  });
  // Build a map of clerk_user_id → id and update profiles array
  const profileIdMap = new Map(dbProfiles.map((p) => [p.clerk_user_id, p.id]));
  for (const p of profiles) {
    const dbId = profileIdMap.get(p.clerk_user_id);
    if (dbId) p.id = dbId;
  }
  console.log(`  Resolved ${dbProfiles.length} profile IDs`);

  // 3. Grant credits to ~30% of profiles (use timestamp for uniqueness)
  console.log("\nGranting test credits to 30% of profiles...");
  const creditProfiles = profiles.filter(() => Math.random() < 0.3);
  const ts = Date.now();

  // Create payment records first (listing_credit.payment_id is NOT NULL)
  const paymentRows = creditProfiles.map((p, i) => ({
    id: randomUUID(),
    profile_id: p.id,
    amount: randomChoice([90, 150, 400, 1000]),
    currency: "KES",
    status: "initiated",
    payment_purpose: "credit_bundle",
    payment_provider: "mpesa_daraja",
    provider_receipt_number: `SIM-${ts}-${i}`,
    provider_checkout_id: `SIM-CK-${ts}-${i}`,
    created_at: new Date().toISOString(),
  }));

  for (let i = 0; i < paymentRows.length; i += BATCH_SIZE) {
    await supabaseInsert("payment", paymentRows.slice(i, i + BATCH_SIZE));
  }
  console.log(`  Created ${paymentRows.length} payment records (initiated)`);

  // Update payments to 'successful'
  for (const p of paymentRows) {
    await fetch(`${SUPABASE_URL}/rest/v1/payment?id=eq.${p.id}`, {
      method: "PATCH",
      headers: supabaseHeaders,
      body: JSON.stringify({ status: "successful", confirmed_at: new Date().toISOString() }),
    });
  }
  console.log(`  Updated ${paymentRows.length} payments to successful`);

  // Now create credit records linked to payments
  const creditRows = creditProfiles.map((p, i) => ({
    id: randomUUID(),
    profile_id: p.id,
    payment_id: paymentRows[i].id,
    credits_purchased: randomChoice([3, 5, 10, 15, 40]),
    credits_remaining: randomChoice([1, 2, 3, 5, 10]),
    created_at: new Date().toISOString(),
  }));

  for (let i = 0; i < creditRows.length; i += BATCH_SIZE) {
    await supabaseInsert("listing_credit", creditRows.slice(i, i + BATCH_SIZE));
  }
  console.log(`  Granted credits to ${creditRows.length} profiles`);

  // 4. Generate listings (check for existing ones first)
  console.log(`\nChecking for existing sim listings...`);
  const existingListings = await supabaseSelect("listing", "reference", {
    reference: "like.AGL-SIM%",
  });
  const existingRefs = new Set(existingListings.map((l) => l.reference));
  console.log(`  Found ${existingRefs.size} existing sim listings`);

  console.log(`\nGenerating ${NUM_LISTINGS} synthetic listings...`);
  const allListings = [];

  for (let i = 1; i <= NUM_LISTINGS; i++) {
    const seller = randomChoice(profiles);
    const county = randomChoice(counties);
    const activity = randomChoice(POSTING_ACTIVITIES);

    let title, customCategory, priceType;
    if (activity === "sell_produce") {
      title = randomChoice(PRODUCE_TITLES);
      customCategory = "Produce";
    } else if (activity === "sell_livestock") {
      title = randomChoice(LIVESTOCK_TITLES);
      customCategory = "Livestock";
    } else if (activity === "advertise_inputs" || activity === "advertise_equipment") {
      title = randomChoice(PRODUCTS_TITLES);
      customCategory = "Agricultural Inputs";
    } else if (activity === "offer_service") {
      title = randomChoice(SERVICES_TITLES);
      customCategory = "Services";
    } else if (activity === "publish_institutional_offering") {
      title = randomChoice(INSTITUTIONAL_TITLES);
      customCategory = "Financial Services";
    } else {
      title = randomChoice(PRODUCE_TITLES);
      customCategory = "General";
    }

    const fullTitle = `[SIM] ${title}`;
    const slug = `sim-${i}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").substring(0, 40)}`;
    const reference = `AGL-SIM${String(i).padStart(6, "0")}`;
    const status = Math.random() < 0.7 ? "active" : randomChoice(["draft", "paused", "expired", "sold"]);
    const isCommercial = activity !== "start_discussion" && activity !== "other";

    allListings.push({
      id: randomUUID(),
      seller_profile_id: seller.id,
      title: fullTitle,
      slug: slug,
      reference: reference,
      description: `Synthetic test listing for load testing simulation. ${title} available in ${county.name} county. Contact for more details.`,
      price: randomPrice(),
      currency: "KES",
      price_unit: randomChoice(PRICE_UNITS),
      price_type: randomChoice(PRICE_TYPES),
      condition: randomChoice(CONDITIONS),
      custom_category: customCategory,
      location_id: county.id,
      status: status,
      posting_activity: activity,
      moderation_status: "approved",
      payment_state: status === "active" ? "paid" : "unpaid",
      entitlement_state: status === "active" ? "consumed" : "not_applicable",
      verification_state: "verified",
      publication_state: status === "active" ? "published" : "draft",
      authorisation_method: status === "active" ? (isCommercial ? "credits" : "free_entitlement") : null,
      commercial_classification: isCommercial,
      is_featured: Math.random() < 0.05,
      published_at: status === "active" ? new Date(Date.now() - randomInt(1, 60) * 86400000).toISOString() : null,
      expires_at: status === "active" ? new Date(Date.now() + randomInt(1, 30) * 86400000).toISOString() : null,
      created_at: new Date(Date.now() - randomInt(1, 90) * 86400000).toISOString(),
    });
  }

  // Insert listings in batches (skip existing)
  let insertedListings = 0;
  const newListings = allListings.filter((l) => !existingRefs.has(l.reference));
  console.log(`  ${newListings.length} new listings to insert (skipping ${existingRefs.size} existing)`);
  for (let i = 0; i < newListings.length; i += BATCH_SIZE) {
    const batch = newListings.slice(i, i + BATCH_SIZE);
    try {
      await supabaseInsert("listing", batch);
      insertedListings += batch.length;
    } catch (e) {
      console.error(`\n  Batch insert failed at ${insertedListings}: ${e.message.substring(0, 200)}`);
      for (const row of batch) {
        try {
          await supabaseInsert("listing", [row]);
          insertedListings++;
        } catch (e2) { /* skip */ }
      }
    }
    process.stdout.write(`\r  Listings: ${insertedListings}/${newListings.length}`);
  }
  console.log(" ✓");

  // 5. Generate comments on active listings
  console.log("\nGenerating comments...");
  const activeListings = allListings.filter((l) => l.status === "active");
  const commentBatch = [];
  const numComments = Math.min(2000, activeListings.length);
  for (let i = 0; i < numComments; i++) {
    const listing = randomChoice(activeListings);
    const author = randomChoice(profiles);
    commentBatch.push({
      id: randomUUID(),
      target_category: "listing",
      listing_id: listing.id,
      author_profile_id: author.id,
      body: `Test comment ${i}: Interested in this product. Is it still available?`,
      body_hash: `sim-hash-${i}`,
      path: `/${listing.id}/${randomUUID()}`,
      depth: 0,
      status: "visible",
      like_count: randomInt(0, 10),
      dislike_count: 0,
      reply_count: 0,
      created_at: new Date(Date.now() - randomInt(1, 30) * 86400000).toISOString(),
    });
  }
  try {
    for (let i = 0; i < commentBatch.length; i += BATCH_SIZE) {
      await supabaseInsert("listing_comment", commentBatch.slice(i, i + BATCH_SIZE));
    }
    console.log(`  Created ${commentBatch.length} comments`);
  } catch (e) {
    console.error(`  Comments failed: ${e.message.substring(0, 200)}`);
  }

  // 6. Generate reactions
  console.log("Generating reactions...");
  const reactionBatch = [];
  const numReactions = Math.min(5000, activeListings.length);
  for (let i = 0; i < numReactions; i++) {
    const listing = randomChoice(activeListings);
    const profile = randomChoice(profiles);
    reactionBatch.push({
      target_category: "listing",
      listing_id: listing.id,
      profile_id: profile.id,
      reaction: Math.random() < 0.8 ? "like" : "dislike",
      created_at: new Date(Date.now() - randomInt(1, 30) * 86400000).toISOString(),
    });
  }
  try {
    for (let i = 0; i < reactionBatch.length; i += BATCH_SIZE) {
      await supabaseInsert("listing_reaction", reactionBatch.slice(i, i + BATCH_SIZE));
    }
    console.log(`  Created ${reactionBatch.length} reactions`);
  } catch (e) {
    console.error(`  Reactions failed: ${e.message.substring(0, 200)}`);
  }

  // 7. Generate favourites
  console.log("Generating favourites...");
  const favBatch = [];
  const numFavs = Math.min(3000, activeListings.length);
  for (let i = 0; i < numFavs; i++) {
    const listing = randomChoice(activeListings);
    const profile = randomChoice(profiles);
    favBatch.push({
      profile_id: profile.id,
      listing_id: listing.id,
      created_at: new Date(Date.now() - randomInt(1, 30) * 86400000).toISOString(),
    });
  }
  try {
    for (let i = 0; i < favBatch.length; i += BATCH_SIZE) {
      await supabaseInsert("favorite", favBatch.slice(i, i + BATCH_SIZE));
    }
    console.log(`  Created ${favBatch.length} favourites`);
  } catch (e) {
    console.error(`  Favourites failed: ${e.message.substring(0, 200)}`);
  }

  // Summary
  console.log("\n=== Generation Complete ===");
  console.log(`Profiles:     ${insertedProfiles}`);
  console.log(`Credits:      ${creditRows.length}`);
  console.log(`Listings:     ${insertedListings}`);
  console.log(`Comments:     ${commentBatch.length}`);
  console.log(`Reactions:    ${reactionBatch.length}`);
  console.log(`Favourites:   ${favBatch.length}`);

  return {
    profiles: insertedProfiles,
    credits: creditRows.length,
    listings: insertedListings,
    comments: commentBatch.length,
    reactions: reactionBatch.length,
    favourites: favBatch.length,
  };
}

main().then((result) => {
  console.log("\nDone.");
  process.exit(0);
}).catch((err) => {
  console.error("\nFATAL:", err.message);
  process.exit(1);
});