/**
 * Agrilink Vercel Load Test — Corrected k6 Script
 *
 * Corrections from original:
 *  1. Fixed contact seller payload: { method } → { contact_method }
 *  2. Fixed record view payload: {} → { visitor_identifier }
 *  3. Consistent error measurement across ALL scenarios
 *  4. Failed checks recorded in every scenario
 *  5. Listing discovery via shared cache instead of random page 1-50
 *  6. Correct response parsing (body.listing, body.data.results)
 *  7. Business error detection (body.ok === false, body.error)
 *  8. Skipped operation tracking
 *  9. Proper ramp-up / sustained-load / ramp-down stages
 * 10. Rate-limit (429) awareness with Retry-After
 * 11. Status code distribution tracking
 * 12. Distinguishes network errors, HTTP errors, business errors, skips
 */

import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// ─── Configuration ────────────────────────────────────────────────────────────
const BASE_URL = __ENV.BASE_URL || 'https://agri-link-taupe.vercel.app';

// ─── Custom Metrics ───────────────────────────────────────────────────────────
// Distinguish between error types
const businessErrors = new Rate('business_errors');        // App-level errors in 200 responses
const httpErrors = new Rate('http_errors');                 // 4xx/5xx status codes
const networkErrors = new Rate('network_errors');           // Connection/timeout failures
const skippedOps = new Counter('skipped_operations');       // Operations skipped (no data, etc.)
const failedChecksTotal = new Counter('failed_checks_total'); // All failed check() calls

// Per-endpoint latency trends
const homepageLatency = new Trend('homepage_latency', true);
const searchLatency = new Trend('search_latency', true);
const listingDetailLatency = new Trend('listing_detail_latency', true);
const contactLatency = new Trend('contact_latency', true);
const categoriesLatency = new Trend('categories_latency', true);
const countiesLatency = new Trend('counties_latency', true);

// Status code distribution
const status200 = new Counter('status_200');
const status400 = new Counter('status_400');
const status404 = new Counter('status_404');
const status422 = new Counter('status_422');
const status429 = new Counter('status_429');
const status500 = new Counter('status_500');
const statusOther = new Counter('status_other');

// ─── Test Options ─────────────────────────────────────────────────────────────
// Progressive stages: ramp-up → sustained → ramp-down
// Each stage is 60s to allow sufficient measurement time
const VU_STAGES = __ENV.VU_STAGES || '5,10,25,50,100,250,500,1000';

function buildStages() {
  const vuCounts = VU_STAGES.split(',').map(v => parseInt(v.trim(), 10));
  const stages = [];
  for (const vus of vuCounts) {
    stages.push({ target: vus, duration: '1m' });  // ramp-up + sustained
  }
  // ramp-down
  stages.push({ target: 0, duration: '30s' });
  return stages;
}

export const options = {
  stages: buildStages(),
  thresholds: {
    http_req_failed: ['rate<0.05'],        // <5% network/transport failures
    http_req_duration: ['p(95)<2000'],     // p95 < 2s
    business_errors: ['rate<0.10'],        // <10% business-level errors
    http_errors: ['rate<0.05'],            // <5% HTTP 4xx/5xx errors
    network_errors: ['rate<0.02'],         // <2% network/connection errors
  },
  noConnectionReuse: false,
  userAgent: 'Agrilink-k6-VercelLoadTest/2.0',
  // Cloud execution tag
  tags: { test_run: 'vercel-prod-' + new Date().toISOString().slice(0, 10) },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Record status code in the distribution counters.
 */
function recordStatus(status) {
  if (status === 200) status200.add(1);
  else if (status === 400) status400.add(1);
  else if (status === 404) status404.add(1);
  else if (status === 422) status422.add(1);
  else if (status === 429) status429.add(1);
  else if (status >= 500) status500.add(1);
  else if (status > 0) statusOther.add(1);
}

/**
 * Classify and record an HTTP response's error state.
 * @param {boolean} expectJson - whether the endpoint returns JSON (skip body check for HTML)
 * Returns the error type string, or null for success.
 */
function classifyResponse(res, groupName, expectJson = true) {
  // Network error (k6 sets status=0 for connection/timeout failures)
  if (res.status === 0 || res.error) {
    networkErrors.add(1);
    httpErrors.add(1);
    return 'network';
  }

  recordStatus(res.status);

  // HTTP error (4xx/5xx)
  if (res.status >= 400) {
    httpErrors.add(1);
    if (res.status === 429) {
      // Rate limited — respect Retry-After if provided
      const retryAfter = res.headers['Retry-After'];
      if (retryAfter) {
        sleep(Math.min(parseInt(retryAfter, 10) || 1, 5));
      }
    }
    return 'http_error';
  }

  // Business error detection only for JSON API endpoints (not homepage HTML)
  if (expectJson && res.status === 200) {
    try {
      const body = JSON.parse(res.body);
      // Search API returns { ok: false, error: {...} }
      // Other APIs return { error: "..." } or { success: true }
      if (body.ok === false || (body.error && !body.success)) {
        businessErrors.add(1);
        return 'business_error';
      }
    } catch {
      // Non-JSON response to a JSON endpoint — business error
      businessErrors.add(1);
      return 'business_error';
    }
  }

  // Success
  businessErrors.add(0);
  httpErrors.add(0);
  networkErrors.add(0);
  return null;
}

/**
 * Run a check and record failures consistently.
 */
function runCheck(res, checkName, checkFn, groupName) {
  const ok = check(res, { [checkName]: checkFn });
  if (!ok) {
    failedChecksTotal.add(1);
  }
  return ok;
}

/**
 * Parse JSON body safely.
 */
function parseBody(res) {
  try {
    return JSON.parse(res.body);
  } catch {
    return null;
  }
}

// ─── Listing ID Cache ─────────────────────────────────────────────────────────
// Fetch a batch of listing IDs once per VU and reuse them.
// This avoids wasteful random searches on pages 1-50.
const listingCache = [];

function fetchListingIds(count = 20) {
  const res = http.get(
    `${BASE_URL}/api/search?page=1&pageSize=${count}&sort=recent`,
    { tags: { endpoint: 'search_for_cache' } }
  );
  const body = parseBody(res);
  if (body && body.data && body.data.results) {
    for (const r of body.data.results) {
      if (r.id) listingCache.push(r.id);
    }
  }
  return res;
}

function getRandomListingId() {
  if (listingCache.length === 0) return null;
  return listingCache[Math.floor(Math.random() * listingCache.length)];
}

// ─── Scenarios ───────────────────────────────────────────────────────────────

function browseHomepage() {
  group('browse_homepage', () => {
    const res = http.get(`${BASE_URL}/`, { tags: { endpoint: 'homepage' } });
    homepageLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'browse_homepage', false);  // HTML, not JSON
    runCheck(res, 'homepage 200', r => r.status === 200, 'browse_homepage');
  });
}

function searchListings() {
  group('search_listings', () => {
    const queries = ['maize', 'tomatoes', 'cattle', 'fertilizer', 'veterinary', '', 'avocado', 'goat'];
    const q = queries[Math.floor(Math.random() * queries.length)];
    const page = Math.floor(Math.random() * 5) + 1;  // pages 1-5 only (not 1-50)
    const res = http.get(
      `${BASE_URL}/api/search?q=${encodeURIComponent(q)}&page=${page}&pageSize=20`,
      { tags: { endpoint: 'search' } }
    );
    searchLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'search_listings');

    // Verify response structure: { ok: true, data: { results: [...], pagination: {...} } }
    const body = parseBody(res);
    runCheck(res, 'search 200', r => r.status === 200, 'search_listings');
    runCheck(res, 'search has ok=true', r => {
      const b = parseBody(r);
      return b && b.ok === true;
    }, 'search_listings');
    runCheck(res, 'search has results array', r => {
      const b = parseBody(r);
      return b && b.data && Array.isArray(b.data.results);
    }, 'search_listings');
    runCheck(res, 'search has pagination', r => {
      const b = parseBody(r);
      return b && b.data && b.data.pagination && typeof b.data.pagination.total === 'number';
    }, 'search_listings');
  });
}

function filterByCategory() {
  group('filter_category', () => {
    const res = http.get(
      `${BASE_URL}/api/search?page=1&pageSize=20&listingType=produce`,
      { tags: { endpoint: 'search_category' } }
    );
    searchLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'filter_category');
    runCheck(res, 'category filter 200', r => r.status === 200, 'filter_category');

    // Verify business success
    const body = parseBody(res);
    runCheck(res, 'category filter has results', r => {
      const b = parseBody(r);
      return b && b.data && Array.isArray(b.data.results) && b.data.results.length > 0;
    }, 'filter_category');
  });
}

function filterByPrice() {
  group('filter_price', () => {
    const minPrice = Math.floor(Math.random() * 1000);
    const maxPrice = minPrice + Math.floor(Math.random() * 50000) + 1000;
    const res = http.get(
      `${BASE_URL}/api/search?minPrice=${minPrice}&maxPrice=${maxPrice}&page=1&pageSize=20`,
      { tags: { endpoint: 'search_price' } }
    );
    searchLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'filter_price');
    runCheck(res, 'price filter 200', r => r.status === 200, 'filter_price');

    // Verify business success
    runCheck(res, 'price filter has results', r => {
      const b = parseBody(r);
      return b && b.data && Array.isArray(b.data.results);
    }, 'filter_price');
  });
}

function viewListingDetail() {
  group('view_listing_detail', () => {
    let listingId = getRandomListingId();

    // If cache is empty, do ONE search to populate it
    if (!listingId) {
      const searchRes = fetchListingIds(20);
      classifyResponse(searchRes, 'view_listing_detail_search');
      listingId = getRandomListingId();
    }

    if (!listingId) {
      skippedOps.add(1);
      return; // No listing available — skip, don't fail
    }

    const res = http.get(`${BASE_URL}/api/listings/${listingId}`, {
      tags: { endpoint: 'listing_detail' },
    });
    listingDetailLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'view_listing_detail');

    // Verify response structure: { listing: { id, title, ... } }
    runCheck(res, 'listing detail 200', r => r.status === 200, 'view_listing_detail');
    runCheck(res, 'listing has title', r => {
      const b = parseBody(r);
      return b && b.listing && typeof b.listing.title === 'string' && b.listing.title.length > 0;
    }, 'view_listing_detail');
    runCheck(res, 'listing has id', r => {
      const b = parseBody(r);
      return b && b.listing && typeof b.listing.id === 'string';
    }, 'view_listing_detail');
  });
}

function recordListingView() {
  group('record_view', () => {
    let listingId = getRandomListingId();

    if (!listingId) {
      const searchRes = fetchListingIds(20);
      classifyResponse(searchRes, 'record_view_search');
      listingId = getRandomListingId();
    }

    if (!listingId) {
      skippedOps.add(1);
      return;
    }

    // CORRECTED: API requires { visitor_identifier: string }, not {}
    const visitorId = `k6-vu-${__VU}-iter-${__ITER}`;
    const res = http.post(
      `${BASE_URL}/api/listings/${listingId}/view`,
      JSON.stringify({ visitor_identifier: visitorId }),
      { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'listing_view' } }
    );
    const errType = classifyResponse(res, 'record_view');

    // 200 = success, 422 = validation error (shouldn't happen with correct payload)
    runCheck(res, 'view recorded', r => r.status === 200, 'record_view');
  });
}

function contactSeller() {
  group('contact_seller', () => {
    let listingId = getRandomListingId();

    if (!listingId) {
      const searchRes = fetchListingIds(20);
      classifyResponse(searchRes, 'contact_seller_search');
      listingId = getRandomListingId();
    }

    if (!listingId) {
      skippedOps.add(1);
      return;
    }

    // CORRECTED: API expects { contact_method: "whatsapp" | "telephone" }, not { method: "whatsapp" }
    const methods = ['whatsapp', 'telephone'];
    const method = methods[Math.floor(Math.random() * methods.length)];
    const res = http.post(
      `${BASE_URL}/api/listings/${listingId}/contact`,
      JSON.stringify({ contact_method: method }),
      { headers: { 'Content-Type': 'application/json' }, tags: { endpoint: 'contact' } }
    );
    contactLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'contact_seller');

    // 200 = success, 403 = seller hasn't enabled method, 404 = listing not found, 429 = rate limited
    runCheck(res, 'contact 200/403/429', r =>
      r.status === 200 || r.status === 403 || r.status === 429,
      'contact_seller'
    );
  });
}

function viewCategories() {
  group('view_categories', () => {
    const res = http.get(`${BASE_URL}/api/categories`, {
      tags: { endpoint: 'categories' },
    });
    categoriesLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'view_categories');
    runCheck(res, 'categories 200', r => r.status === 200, 'view_categories');

    // Verify response structure: { categories: [...] }
    runCheck(res, 'categories is array', r => {
      const b = parseBody(r);
      return b && Array.isArray(b.categories) && b.categories.length > 0;
    }, 'view_categories');
  });
}

function viewCounties() {
  group('view_counties', () => {
    const res = http.get(`${BASE_URL}/api/counties`, {
      tags: { endpoint: 'counties' },
    });
    countiesLatency.add(res.timings.duration);
    const errType = classifyResponse(res, 'view_counties');
    runCheck(res, 'counties 200', r => r.status === 200, 'view_counties');

    // Verify response structure: { counties: [...] }
    runCheck(res, 'counties is array', r => {
      const b = parseBody(r);
      return b && Array.isArray(b.counties) && b.counties.length > 0;
    }, 'view_counties');
  });
}

function paginatedSearch() {
  group('paginated_search', () => {
    const page1 = http.get(`${BASE_URL}/api/search?page=1&pageSize=20`, {
      tags: { endpoint: 'search_page1' },
    });
    searchLatency.add(page1.timings.duration);
    classifyResponse(page1, 'paginated_search_p1');

    const page2 = http.get(`${BASE_URL}/api/search?page=2&pageSize=20`, {
      tags: { endpoint: 'search_page2' },
    });
    searchLatency.add(page2.timings.duration);
    classifyResponse(page2, 'paginated_search_p2');

    runCheck(page1, 'page1 200', r => r.status === 200, 'paginated_search');
    runCheck(page2, 'page2 200', r => r.status === 200, 'paginated_search');

    // Check for duplicate IDs between pages
    const body1 = parseBody(page1);
    const body2 = parseBody(page2);
    const results1 = body1?.data?.results || [];
    const results2 = body2?.data?.results || [];

    if (results1.length === 0 || results2.length === 0) {
      skippedOps.add(1);
      return;
    }

    const ids1 = new Set(results1.map(r => r.id));
    const dupes = results2.filter(r => ids1.has(r.id));

    runCheck(
      { status: 200, body: JSON.stringify({ dupes }) },
      'no duplicate across pages',
      r => {
        const b = JSON.parse(r.body);
        return b.dupes.length === 0;
      },
      'paginated_search'
    );
  });
}

// ─── Main Test Function ──────────────────────────────────────────────────────
export default function () {
  // Populate listing cache on first iteration for each VU
  if (listingCache.length === 0) {
    fetchListingIds(50);
  }

  // Weighted random scenario selection (same distribution as original)
  const scenarios = [
    { fn: browseHomepage,    weight: 15 },
    { fn: searchListings,    weight: 25 },
    { fn: filterByCategory,  weight: 10 },
    { fn: filterByPrice,     weight: 10 },
    { fn: viewListingDetail, weight: 20 },
    { fn: recordListingView, weight: 5 },
    { fn: contactSeller,     weight: 5 },
    { fn: viewCategories,    weight: 3 },
    { fn: viewCounties,      weight: 2 },
    { fn: paginatedSearch,   weight: 5 },
  ];

  const totalWeight = scenarios.reduce((sum, s) => sum + s.weight, 0);
  let random = Math.random() * totalWeight;
  for (const scenario of scenarios) {
    random -= scenario.weight;
    if (random <= 0) {
      scenario.fn();
      break;
    }
  }

  // Think time: 1-4 seconds (same as original)
  sleep(Math.random() * 3 + 1);
}

// ─── Setup: pre-populate listing cache ───────────────────────────────────────
export function setup() {
  console.log(`Base URL: ${BASE_URL}`);
  console.log(`Stages: ${JSON.stringify(buildStages())}`);

  // Health check using categories endpoint (no rate limit)
  const healthRes = http.get(`${BASE_URL}/api/categories`);
  if (healthRes.status !== 200) {
    console.error(`Health check failed: ${healthRes.status}`);
    throw new Error('Deployment health check failed');
  }

  console.log(`Health check passed (categories endpoint).`);

  return { baseUrl: BASE_URL };
}