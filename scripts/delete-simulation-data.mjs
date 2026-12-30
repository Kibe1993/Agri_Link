/**
 * Agrilink Simulation Data Cleanup Script
 *
 * Deletes all synthetic data created by generate-simulation-data.mjs.
 * Identifies sim records by:
 *   - email pattern: sim-{n}@agrilink-test.dev
 *   - clerk_user_id prefix: "sim-"
 *   - username prefix: "sim_user_"
 *   - listing title prefix: "[SIM] "
 *
 * Usage: node scripts/delete-simulation-data.mjs
 */


const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const headers = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  "Content-Type": "application/json",
  Prefer: "return=representation",
};

async function supabaseSelect(table, columns, filters) {
  const params = new URLSearchParams({ select: columns });
  for (const [k, v] of Object.entries(filters || {})) {
    params.set(k, v);
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, { headers });
  if (!res.ok) throw new Error(`SELECT ${table} failed: ${res.status} ${await res.text()}`);
  return res.json();
}

async function supabaseDelete(table, filter) {
  // filter is like "id=eq.123"
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${filter}`, {
    method: "DELETE",
    headers: { ...headers, Prefer: "return=representation" },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`DELETE ${table} failed: ${res.status} ${text.substring(0, 500)}`);
  }
  return res.json();
}

async function supabaseRpc(fn, params) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers,
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`RPC ${fn} failed: ${res.status} ${text.substring(0, 500)}`);
  }
  return res.json();
}

async function countRows(table, filter) {
  const params = new URLSearchParams({ select: "id" });
  if (filter) {
    for (const [k, v] of Object.entries(filter)) {
      params.set(k, v);
    }
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${params}`, {
    headers: { ...headers, Prefer: "count=exact" },
  });
  if (!res.ok) return 0;
  const count = res.headers.get("content-range")?.split("/")[1];
  return count ? parseInt(count, 10) : 0;
}

async function main() {
  console.log("=== Agrilink Simulation Data Cleanup ===\n");

  // 1. Find all sim profiles
  console.log("1. Finding simulation profiles...");
  const simProfiles = await supabaseSelect("profile", "id,clerk_user_id,username,email", {
    "clerk_user_id": "like.sim-*",
  });
  console.log(`   Found ${simProfiles.length} sim profiles`);
  const simProfileIds = simProfiles.map((p) => p.id);

  // 2. Find all sim listings
  console.log("2. Finding simulation listings...");
  const simListings = await supabaseSelect("listing", "id,title", {
    "title": "like.[SIM]*",
  });
  console.log(`   Found ${simListings.length} sim listings`);
  const simListingIds = simListings.map((l) => l.id);

  // 3. Delete favorites (by sim listing IDs and sim profile IDs)
  console.log("3. Deleting favorites...");
  let deletedFavorites = 0;
  if (simListingIds.length > 0) {
    // Delete in batches of 100 IDs
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `listing_id=in.(${batch.join(",")})`;
      const deleted = await supabaseDelete("favorite", filter);
      deletedFavorites += deleted.length;
    }
  }
  // Also delete favorites by sim profile IDs
  if (simProfileIds.length > 0) {
    for (let i = 0; i < simProfileIds.length; i += 100) {
      const batch = simProfileIds.slice(i, i + 100);
      const filter = `profile_id=in.(${batch.join(",")})`;
      const deleted = await supabaseDelete("favorite", filter);
      deletedFavorites += deleted.length;
    }
  }
  console.log(`   Deleted ${deletedFavorites} favorites`);

  // 4. Delete listing_reactions (by listing_id; profile column name varies)
  console.log("4. Deleting listing reactions...");
  let deletedReactions = 0;
  if (simListingIds.length > 0) {
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `listing_id=in.(${batch.join(",")})`;
      const deleted = await supabaseDelete("listing_reaction", filter);
      deletedReactions += deleted.length;
    }
  }
  console.log(`   Deleted ${deletedReactions} reactions`);

  // 5. Delete listing_comments (by listing_id only — profile column name varies)
  console.log("5. Deleting listing comments...");
  let deletedComments = 0;
  if (simListingIds.length > 0) {
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `listing_id=in.(${batch.join(",")})`;
      const deleted = await supabaseDelete("listing_comment", filter);
      deletedComments += deleted.length;
    }
  }
  console.log(`   Deleted ${deletedComments} comments`);

  // 6. Delete listing_view records (by sim listing IDs)
  console.log("6. Deleting listing views...");
  let deletedViews = 0;
  if (simListingIds.length > 0) {
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `listing_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("listing_view", filter);
        deletedViews += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedViews} views`);

  // 7. Delete contact_request records (by sim listing IDs)
  console.log("7. Deleting contact requests...");
  let deletedContacts = 0;
  if (simListingIds.length > 0) {
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `listing_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("contact_request", filter);
        deletedContacts += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedContacts} contact requests`);

  // 8. Delete listing_status_history (by sim listing IDs)
  console.log("8. Deleting listing status history...");
  let deletedHistory = 0;
  if (simListingIds.length > 0) {
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `listing_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("listing_status_history", filter);
        deletedHistory += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedHistory} status history records`);

  // 9. Delete posting_activity (by sim profile IDs)
  console.log("9. Deleting posting activity...");
  let deletedActivity = 0;
  if (simProfileIds.length > 0) {
    for (let i = 0; i < simProfileIds.length; i += 100) {
      const batch = simProfileIds.slice(i, i + 100);
      const filter = `profile_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("posting_activity", filter);
        deletedActivity += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedActivity} posting activity records`);

  // 10. Delete entity_media (by sim listing IDs)
  console.log("10. Deleting entity media...");
  let deletedMedia = 0;
  if (simListingIds.length > 0) {
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `entity_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("entity_media", filter);
        deletedMedia += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedMedia} entity media records`);

  // 11. Delete listings
  console.log("11. Deleting simulation listings...");
  let deletedListings = 0;
  if (simListingIds.length > 0) {
    for (let i = 0; i < simListingIds.length; i += 100) {
      const batch = simListingIds.slice(i, i + 100);
      const filter = `id=in.(${batch.join(",")})`;
      const deleted = await supabaseDelete("listing", filter);
      deletedListings += deleted.length;
    }
  }
  console.log(`   Deleted ${deletedListings} listings`);

  // 12. Delete listing_credit (by sim profile IDs)
  console.log("12. Deleting listing credits...");
  let deletedCredits = 0;
  if (simProfileIds.length > 0) {
    for (let i = 0; i < simProfileIds.length; i += 100) {
      const batch = simProfileIds.slice(i, i + 100);
      const filter = `profile_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("listing_credit", filter);
        deletedCredits += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedCredits} credits`);

  // 13. Delete payment (by sim profile IDs)
  console.log("13. Deleting payments...");
  let deletedPayments = 0;
  if (simProfileIds.length > 0) {
    for (let i = 0; i < simProfileIds.length; i += 100) {
      const batch = simProfileIds.slice(i, i + 100);
      const filter = `profile_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("payment", filter);
        deletedPayments += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedPayments} payments`);

  // 14. Delete notifications (by sim profile IDs)
  console.log("14. Deleting notifications...");
  let deletedNotifications = 0;
  if (simProfileIds.length > 0) {
    for (let i = 0; i < simProfileIds.length; i += 100) {
      const batch = simProfileIds.slice(i, i + 100);
      const filter = `recipient_id=in.(${batch.join(",")})`;
      try {
        const deleted = await supabaseDelete("notification", filter);
        deletedNotifications += deleted.length;
      } catch (e) { /* table may not exist */ }
    }
  }
  console.log(`   Deleted ${deletedNotifications} notifications`);

  // 15. Delete profiles
  console.log("15. Deleting simulation profiles...");
  let deletedProfiles = 0;
  if (simProfileIds.length > 0) {
    for (let i = 0; i < simProfileIds.length; i += 100) {
      const batch = simProfileIds.slice(i, i + 100);
      const filter = `id=in.(${batch.join(",")})`;
      const deleted = await supabaseDelete("profile", filter);
      deletedProfiles += deleted.length;
    }
  }
  console.log(`   Deleted ${deletedProfiles} profiles`);

  // Summary
  console.log("\n=== Cleanup Complete ===");
  console.log(`Profiles:       ${deletedProfiles}`);
  console.log(`Listings:       ${deletedListings}`);
  console.log(`Credits:        ${deletedCredits}`);
  console.log(`Payments:       ${deletedPayments}`);
  console.log(`Comments:       ${deletedComments}`);
  console.log(`Reactions:      ${deletedReactions}`);
  console.log(`Favorites:      ${deletedFavorites}`);
  console.log(`Views:          ${deletedViews}`);
  console.log(`Contacts:       ${deletedContacts}`);
  console.log(`Status History: ${deletedHistory}`);
  console.log(`Posting Activity: ${deletedActivity}`);
  console.log(`Entity Media:   ${deletedMedia}`);
  console.log(`Notifications:  ${deletedNotifications}`);
}

main().catch((e) => {
  console.error("Cleanup failed:", e.message);
  process.exit(1);
});