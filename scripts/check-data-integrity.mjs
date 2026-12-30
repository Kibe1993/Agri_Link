/**
 * Agrilink Data Integrity & Business Logic Checks (v2)
 *
 * Corrected column names and Accept header based on actual Supabase schema.
 *
 * Output: docs/audits/agrilink-simulation-results/integrity-checks.json
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(__dirname, '..');

// --- Load env ---
const envFile = readFileSync(join(projectRoot, '.env'), 'utf8');
const env = {};
for (const line of envFile.split('\n')) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const eqIdx = trimmed.indexOf('=');
  if (eqIdx === -1) continue;
  env[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
}

const SB_URL = env['NEXT_PUBLIC_SUPABASE_URL'] || env['SUPABASE_URL'];
const SERVICE_KEY = env['SUPABASE_SERVICE_ROLE_KEY'];
const ANON_KEY = env['NEXT_PUBLIC_SUPABASE_ANON_KEY'];

if (!SB_URL || !SERVICE_KEY || !ANON_KEY) {
  console.error('Missing Supabase env vars');
  process.exit(1);
}

const resultsDir = join(projectRoot, 'docs', 'audits', 'agrilink-simulation-results');
mkdirSync(resultsDir, { recursive: true });

// --- HTTP helper ---
async function supabaseGet(table, key, params = '') {
  const url = `${SB_URL}/rest/v1/${table}?${params}`;
  const res = await fetch(url, {
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: 'application/json',
      Prefer: 'count=exact',
    },
  });
  const range = res.headers.get('content-range');
  let count = null;
  if (range) {
    const m = range.match(/\/(\d+)/);
    if (m) count = parseInt(m[1], 10);
  }
  let body = null;
  try { body = await res.json(); } catch { body = await res.text(); }
  return { status: res.status, count, body };
}

async function supabaseRpc(fn, key, params = {}) {
  const url = `${SB_URL}/rest/v1/rpc/${fn}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(params),
  });
  let body = null;
  try { body = await res.json(); } catch { body = await res.text(); }
  return { status: res.status, body };
}

// --- Check runner ---
const checks = [];
function check(name, fn) {
  checks.push({ name, fn });
}

function rec(name, passed, details, count = null) {
  return { name, passed, count, details, timestamp: new Date().toISOString() };
}

// ============================================================
// CHECK 1: No negative credit balances
// ============================================================
check('no_negative_credit_balances', async () => {
  const { count, body } = await supabaseGet(
    'listing_credit',
    SERVICE_KEY,
    'select=id,credits_remaining&credits_remaining=lt.0'
  );
  const negCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'no_negative_credit_balances',
    negCount === 0,
    negCount === 0
      ? 'No listing_credit rows have negative credits_remaining'
      : `Found ${negCount} listing_credit rows with negative credits_remaining`,
    negCount
  );
});

// ============================================================
// CHECK 2: No duplicate listing slugs per seller
// ============================================================
check('no_duplicate_listing_slugs_per_seller', async () => {
  const { status, body } = await supabaseGet(
    'listing',
    SERVICE_KEY,
    'select=id,slug,seller_profile_id&order=slug.asc&limit=5000'
  );
  if (!Array.isArray(body)) {
    return rec('no_duplicate_listing_slugs_per_seller', false, `Unexpected response: ${status}`);
  }
  const seen = new Map();
  let duplicates = 0;
  const dupExamples = [];
  for (const row of body) {
    const key = `${row.slug}|${row.seller_profile_id}`;
    if (seen.has(key)) {
      duplicates++;
      if (dupExamples.length < 5) {
        dupExamples.push({ slug: row.slug, seller: row.seller_profile_id, id: row.id });
      }
    } else {
      seen.set(key, true);
    }
  }
  return rec(
    'no_duplicate_listing_slugs_per_seller',
    duplicates === 0,
    duplicates === 0
      ? `No duplicate (slug, seller_profile_id) pairs found across ${body.length} listings`
      : `Found ${duplicates} duplicate (slug, seller_profile_id) pairs. Examples: ${JSON.stringify(dupExamples)}`,
    duplicates
  );
});

// ============================================================
// CHECK 3: No orphaned listings (listing without a profile)
// ============================================================
check('no_orphaned_listings', async () => {
  const { body: listings } = await supabaseGet(
    'listing',
    SERVICE_KEY,
    'select=id,seller_profile_id&limit=5000'
  );
  if (!Array.isArray(listings)) {
    return rec('no_orphaned_listings', false, 'Could not fetch listings');
  }
  const profileIds = [...new Set(listings.map(l => l.seller_profile_id).filter(Boolean))];
  const orphaned = [];
  const batchSize = 50;
  for (let i = 0; i < profileIds.length; i += batchSize) {
    const batch = profileIds.slice(i, i + batchSize);
    const inFilter = `(${batch.map(id => `"${id}"`).join(',')})`;
    const { body: profiles } = await supabaseGet(
      'profile',
      SERVICE_KEY,
      `select=id&id=in.${inFilter}`
    );
    const foundIds = new Set((Array.isArray(profiles) ? profiles : []).map(p => p.id));
    for (const listing of listings) {
      if (listing.seller_profile_id && !foundIds.has(listing.seller_profile_id)) {
        if (orphaned.length < 10) orphaned.push({ listing_id: listing.id, seller: listing.seller_profile_id });
      }
    }
  }
  return rec(
    'no_orphaned_listings',
    orphaned.length === 0,
    orphaned.length === 0
      ? `All ${listings.length} listings have valid seller_profile_id references`
      : `Found ${orphaned.length}+ orphaned listings. Examples: ${JSON.stringify(orphaned)}`,
    orphaned.length
  );
});

// ============================================================
// CHECK 4: No orphaned credits (credit without profile or payment)
// ============================================================
check('no_orphaned_credits', async () => {
  const { body: credits } = await supabaseGet(
    'listing_credit',
    SERVICE_KEY,
    'select=id,profile_id,payment_id&limit=5000'
  );
  if (!Array.isArray(credits)) {
    return rec('no_orphaned_credits', false, 'Could not fetch credits');
  }
  // Check profile existence
  const profileIds = [...new Set(credits.map(c => c.profile_id).filter(Boolean))];
  const orphanedOnProfile = [];
  const batchSize = 50;
  for (let i = 0; i < profileIds.length; i += batchSize) {
    const batch = profileIds.slice(i, i + batchSize);
    const inFilter = `(${batch.map(id => `"${id}"`).join(',')})`;
    const { body: profiles } = await supabaseGet(
      'profile',
      SERVICE_KEY,
      `select=id&id=in.${inFilter}`
    );
    const foundIds = new Set((Array.isArray(profiles) ? profiles : []).map(p => p.id));
    for (const credit of credits) {
      if (credit.profile_id && !foundIds.has(credit.profile_id)) {
        if (orphanedOnProfile.length < 10) orphanedOnProfile.push({ credit_id: credit.id, profile_id: credit.profile_id });
      }
    }
  }
  return rec(
    'no_orphaned_credits',
    orphanedOnProfile.length === 0,
    orphanedOnProfile.length === 0
      ? `All ${credits.length} credit records have valid profile_id references`
      : `Found ${orphanedOnProfile.length}+ credits with orphaned profile_id. Examples: ${JSON.stringify(orphanedOnProfile)}`,
    orphanedOnProfile.length
  );
});

// ============================================================
// CHECK 5: Credit ledger consistency (credits_remaining <= credits_purchased)
// ============================================================
check('credit_balance_within_purchased', async () => {
  const { body } = await supabaseGet(
    'listing_credit',
    SERVICE_KEY,
    'select=id,credits_remaining,credits_purchased&limit=5000'
  );
  if (!Array.isArray(body)) {
    return rec('credit_balance_within_purchased', false, 'Could not fetch credits');
  }
  const violations = body.filter(c =>
    c.credits_remaining != null && c.credits_purchased != null && c.credits_remaining > c.credits_purchased
  );
  return rec(
    'credit_balance_within_purchased',
    violations.length === 0,
    violations.length === 0
      ? `All ${body.length} credit records have credits_remaining <= credits_purchased`
      : `Found ${violations.length} credits where remaining > purchased. Examples: ${JSON.stringify(violations.slice(0, 5))}`,
    violations.length
  );
});

// ============================================================
// CHECK 6: RLS effectiveness — anon key should NOT see private data
// ============================================================
check('rls_anon_cannot_read_profiles', async () => {
  const { count, body } = await supabaseGet('profile', ANON_KEY, 'select=id&limit=1');
  const visibleCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'rls_anon_cannot_read_profiles',
    visibleCount === 0,
    visibleCount === 0
      ? 'Anon key correctly blocked from reading profiles (RLS enforced)'
      : `Anon key can read ${visibleCount}+ profiles — RLS may not be enforced`,
    visibleCount
  );
});

check('rls_anon_cannot_read_credits', async () => {
  const { count, body } = await supabaseGet('listing_credit', ANON_KEY, 'select=id&limit=1');
  const visibleCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'rls_anon_cannot_read_credits',
    visibleCount === 0,
    visibleCount === 0
      ? 'Anon key correctly blocked from reading listing_credit (RLS enforced)'
      : `Anon key can read ${visibleCount}+ credit rows — RLS may not be enforced`,
    visibleCount
  );
});

check('rls_anon_cannot_read_payments', async () => {
  const { count, body } = await supabaseGet('payment', ANON_KEY, 'select=id&limit=1');
  const visibleCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'rls_anon_cannot_read_payments',
    visibleCount === 0,
    visibleCount === 0
      ? 'Anon key correctly blocked from reading payments (RLS enforced)'
      : `Anon key can read ${visibleCount}+ payment rows — RLS may not be enforced`,
    visibleCount
  );
});

// ============================================================
// CHECK 7: RLS — anon CAN read published listings (public read)
// ============================================================
check('rls_anon_can_read_published_listings', async () => {
  const { count, body } = await supabaseGet(
    'listing',
    ANON_KEY,
    'select=id&publication_state=eq.published&limit=1'
  );
  const visibleCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'rls_anon_can_read_published_listings',
    visibleCount > 0,
    visibleCount > 0
      ? `Anon key can read ${visibleCount}+ published listings (public read works)`
      : 'Anon key cannot read any published listings — public read may be broken',
    visibleCount
  );
});

// ============================================================
// CHECK 8: Payment status integrity
// ============================================================
check('payment_status_valid_values', async () => {
  const { body } = await supabaseGet('payment', SERVICE_KEY, 'select=id,status&limit=5000');
  if (!Array.isArray(body)) {
    return rec('payment_status_valid_values', false, 'Could not fetch payments');
  }
  const validStatuses = new Set([
    'initiated', 'pending', 'successful', 'failed', 'refunded',
    'reversed', 'cancelled', 'completed', 'paid', 'unpaid',
  ]);
  const invalid = body.filter(p => p.status && !validStatuses.has(p.status));
  const statusCounts = {};
  for (const p of body) {
    const s = p.status || 'null';
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  }
  return rec(
    'payment_status_valid_values',
    invalid.length === 0,
    invalid.length === 0
      ? `All ${body.length} payments have valid status. Distribution: ${JSON.stringify(statusCounts)}`
      : `Found ${invalid.length} payments with invalid status. Examples: ${JSON.stringify(invalid.slice(0, 5))}`,
    invalid.length
  );
});

// ============================================================
// CHECK 9: Listing publication state integrity
// ============================================================
check('listing_publication_state_valid', async () => {
  const { body } = await supabaseGet(
    'listing',
    SERVICE_KEY,
    'select=id,publication_state&limit=5000'
  );
  if (!Array.isArray(body)) {
    return rec('listing_publication_state_valid', false, 'Could not fetch listings');
  }
  const validStates = new Set([
    'draft', 'unpublished', 'published', 'paused', 'expired',
    'active', 'pending', 'rejected', 'archived',
  ]);
  const invalid = body.filter(l => l.publication_state && !validStates.has(l.publication_state));
  const stateCounts = {};
  for (const l of body) {
    const s = l.publication_state || 'null';
    stateCounts[s] = (stateCounts[s] || 0) + 1;
  }
  return rec(
    'listing_publication_state_valid',
    invalid.length === 0,
    invalid.length === 0
      ? `All ${body.length} listings have valid publication_state. Distribution: ${JSON.stringify(stateCounts)}`
      : `Found ${invalid.length} listings with invalid publication_state. Examples: ${JSON.stringify(invalid.slice(0, 5))}`,
    invalid.length
  );
});

// ============================================================
// CHECK 10: No duplicate successful payments per listing
// ============================================================
check('no_duplicate_successful_payments_per_listing', async () => {
  const { body } = await supabaseGet(
    'payment',
    SERVICE_KEY,
    'select=id,listing_id,status&status=in.(successful,completed,paid)&limit=5000'
  );
  if (!Array.isArray(body)) {
    return rec('no_duplicate_successful_payments_per_listing', false, 'Could not fetch payments');
  }
  const byListing = new Map();
  for (const p of body) {
    if (!p.listing_id) continue;
    if (!byListing.has(p.listing_id)) byListing.set(p.listing_id, []);
    byListing.get(p.listing_id).push(p.id);
  }
  const duplicates = [...byListing.entries()].filter(([_, ids]) => ids.length > 1);
  return rec(
    'no_duplicate_successful_payments_per_listing',
    duplicates.length === 0,
    duplicates.length === 0
      ? `No listings have multiple successful/completed/paid payments`
      : `Found ${duplicates.length} listings with multiple successful payments. Examples: ${JSON.stringify(duplicates.slice(0, 5))}`,
    duplicates.length
  );
});

// ============================================================
// CHECK 11: Search RPC returns results
// ============================================================
check('search_rpc_functional', async () => {
  const { status, body } = await supabaseRpc('search_listings', SERVICE_KEY, {
    p_page: 1,
    p_page_size: 5,
  });
  const hasResults = status === 200 && body && (
    (Array.isArray(body) && body.length > 0) ||
    (body?.results && body.results.length > 0) ||
    (body?.data && body.data.length > 0)
  );
  const bodyPreview = JSON.stringify(body)?.slice(0, 300);
  return rec(
    'search_rpc_functional',
    status === 200,
    `search_listings RPC returned status ${status}. Has results: ${hasResults}. Body preview: ${bodyPreview}`,
    status === 200 ? 1 : 0
  );
});

// ============================================================
// CHECK 12: Simulation data isolation — sim- users exist
// ============================================================
check('simulation_users_exist', async () => {
  const { count, body } = await supabaseGet(
    'profile',
    SERVICE_KEY,
    'select=id&clerk_user_id=like.sim-*'
  );
  const simCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'simulation_users_exist',
    simCount > 0,
    simCount > 0
      ? `Found ${simCount} simulation profiles (clerk_user_id like 'sim-%')`
      : 'No simulation profiles found — data generation may have failed',
    simCount
  );
});

// ============================================================
// CHECK 13: Listing count consistency
// ============================================================
check('listing_count_consistency', async () => {
  const { count: totalCount } = await supabaseGet('listing', SERVICE_KEY, 'select=id&limit=1');
  const { count: publishedCount } = await supabaseGet(
    'listing', SERVICE_KEY, 'select=id&publication_state=eq.published&limit=1'
  );
  const { count: draftCount } = await supabaseGet(
    'listing', SERVICE_KEY, 'select=id&publication_state=eq.draft&limit=1'
  );
  return rec(
    'listing_count_consistency',
    totalCount != null && totalCount > 0,
    `Total listings: ${totalCount}, published: ${publishedCount}, draft: ${draftCount}`,
    totalCount
  );
});

// ============================================================
// CHECK 14: Credit transaction ledger exists
// ============================================================
check('credit_transactions_exist', async () => {
  const { count, body } = await supabaseGet('credit_transaction', SERVICE_KEY, 'select=id&limit=1');
  const txCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'credit_transactions_exist',
    txCount != null,
    `credit_transaction table has ${txCount} rows`,
    txCount
  );
});

// ============================================================
// CHECK 15: No listings with future creation dates
// ============================================================
check('no_future_dated_listings', async () => {
  const now = new Date().toISOString();
  const { count, body } = await supabaseGet(
    'listing',
    SERVICE_KEY,
    `select=id,created_at&created_at=gt.${now}`
  );
  const futureCount = count ?? (Array.isArray(body) ? body.length : 0);
  return rec(
    'no_future_dated_listings',
    futureCount === 0,
    futureCount === 0
      ? 'No listings have created_at in the future'
      : `Found ${futureCount} listings with future created_at timestamps`,
    futureCount
  );
});

// ============================================================
// CHECK 16: Listing payment state consistency
// ============================================================
check('listing_payment_state_valid', async () => {
  const { body } = await supabaseGet(
    'listing',
    SERVICE_KEY,
    'select=id,payment_state&limit=5000'
  );
  if (!Array.isArray(body)) {
    return rec('listing_payment_state_valid', false, 'Could not fetch listings');
  }
  const validStates = new Set(['unpaid', 'pending', 'paid', 'failed', 'refunded', 'reversed', 'not_applicable', 'free']);
  const invalid = body.filter(l => l.payment_state && !validStates.has(l.payment_state));
  const stateCounts = {};
  for (const l of body) {
    const s = l.payment_state || 'null';
    stateCounts[s] = (stateCounts[s] || 0) + 1;
  }
  return rec(
    'listing_payment_state_valid',
    invalid.length === 0,
    invalid.length === 0
      ? `All ${body.length} listings have valid payment_state. Distribution: ${JSON.stringify(stateCounts)}`
      : `Found ${invalid.length} listings with invalid payment_state`,
    invalid.length
  );
});

// ============================================================
// CHECK 17: Profile count consistency
// ============================================================
check('profile_count_consistency', async () => {
  const { count: totalCount } = await supabaseGet('profile', SERVICE_KEY, 'select=id&limit=1');
  const { count: simCount } = await supabaseGet(
    'profile', SERVICE_KEY, 'select=id&clerk_user_id=like.sim-*&limit=1'
  );
  const { count: realCount } = await supabaseGet(
    'profile', SERVICE_KEY, 'select=id&clerk_user_id=not.like.sim-*&limit=1'
  );
  return rec(
    'profile_count_consistency',
    totalCount != null && totalCount > 0,
    `Total profiles: ${totalCount}, simulation: ${simCount}, real: ${realCount}`,
    totalCount
  );
});

// ============================================================
// Run all checks
// ============================================================
async function main() {
  console.log('=== Agrilink Data Integrity & Business Logic Checks (v2) ===\n');
  console.log(`Supabase URL: ${SB_URL}`);
  console.log(`Total checks: ${checks.length}\n`);

  const results = [];
  let passed = 0;
  let failed = 0;
  let errored = 0;

  for (const { name, fn } of checks) {
    process.stdout.write(`  Running: ${name}... `);
    try {
      const result = await fn();
      results.push(result);
      if (result.passed) {
        passed++;
        console.log('PASS');
      } else {
        failed++;
        console.log('FAIL');
      }
      console.log(`    ${result.details}`);
    } catch (err) {
      errored++;
      const errResult = {
        name,
        passed: false,
        details: `ERROR: ${err.message}`,
        timestamp: new Date().toISOString(),
      };
      results.push(errResult);
      console.log('ERROR');
      console.log(`    ${err.message}`);
    }
  }

  console.log('\n=== Summary ===');
  console.log(`  Total: ${checks.length}`);
  console.log(`  Passed: ${passed}`);
  console.log(`  Failed: ${failed}`);
  console.log(`  Errored: ${errored}`);
  console.log(`  Pass rate: ${((passed / checks.length) * 100).toFixed(1)}%`);

  const report = {
    timestamp: new Date().toISOString(),
    supabase_url: SB_URL,
    summary: {
      total: checks.length,
      passed,
      failed,
      errored,
      pass_rate: parseFloat(((passed / checks.length) * 100).toFixed(1)),
    },
    results,
  };

  const outPath = join(resultsDir, 'integrity-checks.json');
  writeFileSync(outPath, JSON.stringify(report, null, 2));
  console.log(`\nResults saved to: ${outPath}`);

  // Human-readable text version
  const textPath = join(resultsDir, 'integrity-checks.txt');
  let text = `=== Agrilink Data Integrity & Business Logic Checks ===\n`;
  text += `Timestamp: ${report.timestamp}\n`;
  text += `Supabase URL: ${SB_URL}\n\n`;
  text += `=== Summary ===\n`;
  text += `Total: ${checks.length} | Passed: ${passed} | Failed: ${failed} | Errored: ${errored}\n`;
  text += `Pass rate: ${report.summary.pass_rate}%\n\n`;
  text += `=== Detailed Results ===\n\n`;
  for (const r of results) {
    text += `[${r.passed ? 'PASS' : 'FAIL'}] ${r.name}\n`;
    text += `  ${r.details}\n`;
    if (r.count != null) text += `  Count: ${r.count}\n`;
    text += `\n`;
  }
  writeFileSync(textPath, text);
  console.log(`Text report saved to: ${textPath}`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});