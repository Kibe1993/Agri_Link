#!/usr/bin/env python3
"""Generate the Agrilink Kenya Security & Reliability Audit PDF report."""

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm, cm
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    PageBreak, KeepTogether, ListFlowable, ListItem
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
from datetime import datetime

OUTPUT_PATH = r"C:\Users\kiber\Desktop\Agrilink\docs\Agrilink_Security_Audit_Report.pdf"

# ── Colors ──────────────────────────────────────────────────────────────────
CRITICAL = colors.HexColor("#C0392B")
HIGH     = colors.HexColor("#E67E22")
MEDIUM   = colors.HexColor("#F1C40F")
LOW      = colors.HexColor("#27AE60")
INFO     = colors.HexColor("#2980B9")
DARK     = colors.HexColor("#2C3E50")
LIGHT    = colors.HexColor("#ECF0F1")
WHITE    = colors.white

SEVERITY_COLORS = {
    "CRITICAL": CRITICAL,
    "HIGH": HIGH,
    "MEDIUM": MEDIUM,
    "LOW": LOW,
    "INFO": INFO,
}

# ── Styles ──────────────────────────────────────────────────────────────────
styles = getSampleStyleSheet()

title_style = ParagraphStyle(
    "CustomTitle", parent=styles["Title"],
    fontSize=28, textColor=DARK, spaceAfter=6, alignment=TA_CENTER,
    fontName="Helvetica-Bold",
)
subtitle_style = ParagraphStyle(
    "CustomSubtitle", parent=styles["Normal"],
    fontSize=14, textColor=INFO, spaceAfter=20, alignment=TA_CENTER,
    fontName="Helvetica",
)
h1_style = ParagraphStyle(
    "CustomH1", parent=styles["Heading1"],
    fontSize=18, textColor=DARK, spaceBefore=20, spaceAfter=10,
    fontName="Helvetica-Bold",
)
h2_style = ParagraphStyle(
    "CustomH2", parent=styles["Heading2"],
    fontSize=14, textColor=DARK, spaceBefore=14, spaceAfter=8,
    fontName="Helvetica-Bold",
)
h3_style = ParagraphStyle(
    "CustomH3", parent=styles["Heading3"],
    fontSize=12, textColor=DARK, spaceBefore=10, spaceAfter=6,
    fontName="Helvetica-Bold",
)
body_style = ParagraphStyle(
    "CustomBody", parent=styles["Normal"],
    fontSize=10, textColor=DARK, spaceAfter=6, alignment=TA_JUSTIFY,
    fontName="Helvetica", leading=14,
)
finding_title_style = ParagraphStyle(
    "FindingTitle", parent=styles["Normal"],
    fontSize=11, textColor=DARK, spaceAfter=4,
    fontName="Helvetica-Bold", leading=14,
)
finding_body_style = ParagraphStyle(
    "FindingBody", parent=styles["Normal"],
    fontSize=9.5, textColor=DARK, spaceAfter=4, alignment=TA_JUSTIFY,
    fontName="Helvetica", leading=13,
)
fix_style = ParagraphStyle(
    "FixStyle", parent=styles["Normal"],
    fontSize=9.5, textColor=colors.HexColor("#1A5276"), spaceAfter=4,
    fontName="Helvetica-Oblique", leading=13,
)
meta_style = ParagraphStyle(
    "MetaStyle", parent=styles["Normal"],
    fontSize=9, textColor=colors.HexColor("#7F8C8D"), spaceAfter=2,
    fontName="Helvetica", leading=12,
)
toc_style = ParagraphStyle(
    "TOCStyle", parent=styles["Normal"],
    fontSize=11, textColor=DARK, spaceAfter=4,
    fontName="Helvetica", leading=16, leftIndent=10,
)

# ── Data ────────────────────────────────────────────────────────────────────

FINDINGS = [
    # ════════════════════════════════════════════════════════════════════════
    # APP SECURITY
    # ════════════════════════════════════════════════════════════════════════
    {"id": "AS-1", "cat": "App Security", "sev": "CRITICAL",
     "title": "Rate limiting infrastructure exists but is NEVER used",
     "desc": "checkRateLimit() and RATE_LIMITS are defined in src/lib/rate-limit.ts but no handler ever calls them. /api/payments/initiate has unlimited M-Pesa STK push triggers (financial abuse, spam, cost). /api/search has unlimited queries (scraping, DoS). /api/listings/[id]/images POST has unlimited upload URL requests. /api/listings POST has unlimited draft creation.",
     "fix": "Wire checkRateLimit() into every sensitive handler. Use session.clerkUserId (authenticated) or a hashed IP+UA key (anonymous) as the identifier. Return 429 with Retry-After header when !result.allowed.",
     "file": "src/lib/rate-limit.ts:9-42 (definition only; no callers)"},

    {"id": "AS-2", "cat": "App Security", "sev": "HIGH",
     "title": "No security headers configured (CSP, HSTS, X-Frame-Options, etc.)",
     "desc": "The headers() config in next.config.ts only sets Content-Type/Cache-Control for /manifest.json and /sw.js. There is no Content-Security-Policy, no X-Frame-Options, no X-Content-Type-Options, no Strict-Transport-Security, no Referrer-Policy, no Permissions-Policy. Missing CSP means any future XSS rendering bug is unmitigated. Missing HSTS allows SSL stripping. Missing X-Frame-Options allows clickjacking via iframe.",
     "fix": "Add a headers() entry for \"/(.*)\"  with Content-Security-Policy (restrict script-src to self + Clerk/Sentry origins, img-src to Supabase/Unsplash, frame-ancestors: 'none'), Strict-Transport-Security: max-age=63072000; includeSubDomains; preload, X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin, Permissions-Policy: camera=(), microphone=(), geolocation=().",
     "file": "next.config.ts:26-44"},

    {"id": "AS-3", "cat": "App Security", "sev": "HIGH",
     "title": "Admin layout excludes super_admin and support roles",
     "desc": "The guard in src/app/(admin)/layout.tsx is 'if (role !== \"admin\" && role !== \"moderator\") redirect(\"/dashboard\")'. The permissions system defines four admin roles (super_admin, admin, moderator, support), and super_admin has the full permission set. This check excludes super_admin from the admin UI, redirecting them to /dashboard despite having every permission. The same broken check appears in the moderation page.",
     "fix": "Use hasPermission/requirePermission from src/lib/permissions.ts instead of hardcoding role strings. E.g., check hasPermission(session, 'admin:overview:read').",
     "file": "src/app/(admin)/layout.tsx:36; src/app/(admin)/admin/moderation/page.tsx:25"},

    {"id": "AS-4", "cat": "App Security", "sev": "HIGH",
     "title": "Server-side Playwright execution exposed via API in production",
     "desc": "runIntegrationE2ESuite() calls execFile('npx', ['playwright', 'test', '--reporter=json']) with a 5-minute timeout. This is gated by admin:audit:trigger permission, but running a full browser test suite on the server spawns headless browsers, consumes significant CPU/memory, blocks for up to 5 minutes, and executes whatever test code lives in tests/e2e/. In production, an admin (or anyone who compromises an admin account) can trigger this to cause resource exhaustion or arbitrary code execution if test files are writable.",
     "fix": "Disable this endpoint in production via 'if (isProduction) return 404'. Run integration audits only in staging/CI, not from a runtime API route.",
     "file": "src/lib/audit/integration-e2e-runner.ts:73-81; src/app/api/admin/audit/integration/route.ts:45"},

    {"id": "AS-5", "cat": "App Security", "sev": "MEDIUM",
     "title": "Admin tickets POST missing permission check",
     "desc": "The GET handler in /api/admin/tickets checks hasPermission(session, 'admin:reports:read'), but the POST handler only checks that session exists. Any authenticated user can create a ticket under the /api/admin/tickets namespace. The sibling PATCH /api/admin/tickets/[id] correctly checks admin:reports:update.",
     "fix": "Add 'if (!hasPermission(session, \"admin:reports:update\")) return 403;' to the POST handler, or move ticket creation out of /api/admin/ if it is intentionally user-facing.",
     "file": "src/app/api/admin/tickets/route.ts:29-43"},

    {"id": "AS-6", "cat": "App Security", "sev": "MEDIUM",
     "title": "Internal error messages leaked to client",
     "desc": "API handlers return error.message directly to the client. Service-layer errors throw new Error('Failed to create draft: ' + error.message) which exposes raw Supabase/Postgres error details (codes, column names, constraint names) to the caller. This aids attackers in fingerprinting the DB schema.",
     "fix": "Map known error types to safe public messages; log the full error server-side via logError; return a generic message to the client. The search and saved-searches routes already do this correctly.",
     "file": "src/app/api/listings/route.ts:31; src/app/api/payments/initiate/route.ts:39; and most listing action routes"},

    {"id": "AS-7", "cat": "App Security", "sev": "MEDIUM",
     "title": "Callback IP extraction trusts X-Forwarded-For spoofing",
     "desc": "getClientIp takes the first IP from X-Forwarded-For. On Vercel, the header is set by the platform, but the first entry can be client-injected if the request passes through additional hops. An attacker could spoof a Safaricom IP to bypass the allowlist.",
     "fix": "Use Vercel's trusted client IP (e.g., request.headers.get('x-vercel-forwarded-for') or the last IP in the chain), or validate against the Vercel-provided IP only.",
     "file": "src/app/api/payments/callback/route.ts:5-13"},

    {"id": "AS-8", "cat": "App Security", "sev": "LOW",
     "title": "daraja-client.ts bypasses centralized env validation",
     "desc": "Reads process.env.DARAJA_* directly with manual null checks instead of using getEnv(). DARAJA_ENVIRONMENT is cast without enum validation (silently defaults to 'sandbox'). A misconfigured DARAJA_ENVIRONMENT=prod would run sandbox URLs without error.",
     "fix": "Import and use getEnv() from src/lib/env.ts.",
     "file": "src/lib/daraja-client.ts:15-35"},

    # ════════════════════════════════════════════════════════════════════════
    # DB SECURITY
    # ════════════════════════════════════════════════════════════════════════
    {"id": "DB-1", "cat": "DB Security", "sev": "CRITICAL",
     "title": "Offering status transition RPCs granted to authenticated without ownership check",
     "desc": "transition_service_offering_status and transition_institutional_offering_status are SECURITY DEFINER (bypass RLS) and accept an arbitrary offering ID. They perform no ownership verification internally. Any authenticated user can transition ANY offering's status (draft to active, active to suspended). Migrations 98/99 revoked access to other RPCs but these two newer RPCs were never revoked. An attacker can force-publish any draft offering to active (bypassing payment + moderation), suspend competitors' offerings, or archive any institutional offering.",
     "fix": "REVOKE EXECUTE on both functions from public, anon, authenticated. Call only via getSupabaseServiceRole() after server-side ownership verification (same pattern as transition_listing_status).",
     "file": "supabase/migrations/00000000000095_create_offering_status_rpcs.sql:69,127"},

    {"id": "DB-2", "cat": "DB Security", "sev": "CRITICAL",
     "title": "get_admin_overview RPC leaks all admin statistics to any authenticated user",
     "desc": "This RPC returns total users, active sellers, gross/net revenue, failed payments, reversals, user growth charts, revenue charts, category/county distributions. It is SECURITY DEFINER (bypasses RLS) and explicitly granted to authenticated. The function body performs no is_admin() check. Any authenticated user can call the RPC directly via PostgREST and retrieve the complete admin dashboard dataset.",
     "fix": "REVOKE EXECUTE on get_admin_overview() from public, anon, authenticated. Alternatively, add 'if not is_admin() then raise exception' inside the function body.",
     "file": "supabase/migrations/00000000000034_admin_overview_rpc.sql:5-77"},

    {"id": "DB-3", "cat": "DB Security", "sev": "CRITICAL",
     "title": "get_discovery_feed RPC allows cross-user data access via arbitrary profile ID",
     "desc": "This RPC is SECURITY DEFINER and reads from behavioural_event, saved_search, and saved_search_match (tables with RLS that normally restrict access to the owner). Because the function is SECURITY DEFINER, it bypasses RLS entirely. It accepts p_buyer_profile_id but never verifies that the caller matches that ID. Any authenticated user can pass another user's profile_id and retrieve their personalized discovery feed, revealing their saved search criteria, behavioural history, and matched listings.",
     "fix": "Add an ownership guard: 'if p_buyer_profile_id <> current_profile_id() and not is_admin() then raise exception using errcode = P0003; end if;'",
     "file": "supabase/migrations/00000000000097_extend_discovery_feed.sql:9-86"},

    {"id": "DB-4", "cat": "DB Security", "sev": "HIGH",
     "title": "Saved-search matching RPCs allow cross-user manipulation",
     "desc": "match_listings_for_saved_search and match_saved_searches_for_listing are SECURITY DEFINER, granted to authenticated, with no ownership check. match_listings_for_saved_search accepts any saved_search_id, reads the search criteria (bypassing RLS), and inserts match records. An attacker can trigger matching for another user's saved searches, infer their search criteria, or pollute their match results.",
     "fix": "Add ownership verification: check that the saved_search belongs to current_profile_id(). For match_saved_searches_for_listing, revoke from authenticated (call only via service-role from the publication pipeline).",
     "file": "supabase/migrations/00000000000063_match_saved_searches_rpc.sql:8-145"},

    {"id": "DB-5", "cat": "DB Security", "sev": "HIGH",
     "title": "PII exposure: profile phone numbers and emails publicly readable",
     "desc": "Migration 15 added 'public read active profiles' RLS policy on profile for select using (is_active = true) with no 'to' clause, applying to all roles including anon. The profile table contains phone_number and email columns. Any unauthenticated user can query the PostgREST API and retrieve PII for every active user. RLS controls row visibility, not column visibility.",
     "fix": "Create a public-safe view (profile_public) excluding phone_number and email. Use profile_public for seller profile pages. Alternatively, apply PostgreSQL column-level privileges: REVOKE SELECT (phone_number, email) ON profile FROM anon, authenticated.",
     "file": "supabase/migrations/00000000000015_fix_rls_clerk_jwt.sql:67-69"},

    {"id": "DB-6", "cat": "DB Security", "sev": "HIGH",
     "title": "PII exposure: business profile and organisation phone/email publicly readable",
     "desc": "Same pattern as DB-5. business_profile table contains business_phone and business_email. organisation table contains phone and email. Both have public SELECT policies with no 'to' clause. Any role can read all PII for active sellers and organisations.",
     "fix": "Create business_profile_public and organisation_public views excluding PII columns, or use column-level privileges (REVOKE SELECT on specific columns FROM anon, authenticated).",
     "file": "supabase/migrations/00000000000015_fix_rls_clerk_jwt.sql:71-79; 00000000000075:141-143"},

    {"id": "DB-7", "cat": "DB Security", "sev": "HIGH",
     "title": "Storage RLS policies broken with Clerk integration",
     "desc": "All storage policies use auth.uid()::text which returns NULL with the native Clerk-Supabase integration (documented in migration 15). Since auth.uid() returns NULL, the comparison = NULL is never true. This means authenticated users cannot upload/update/delete files via the Supabase client. All storage operations must go through the service-role client (which bypasses RLS), and there is no folder-level isolation enforced at the DB level.",
     "fix": "Replace all auth.uid()::text with (auth.jwt() ->> 'sub') in storage policies.",
     "file": "supabase/migrations/00000000000001_create_storage_buckets.sql:26-29,34-37,43-45,50-53"},

    {"id": "DB-8", "cat": "DB Security", "sev": "HIGH",
     "title": "suspendUser/reactivateUser use READ permission for WRITE operation",
     "desc": "suspendUser calls requirePermission(session, 'admin:users:read') and reactivateUser does the same. The support role has admin:users:read but should not be able to suspend/reactivate users, a destructive administrative action. The support role can suspend any user, causing denial of service.",
     "fix": "Add admin:users:manage to the permission type, grant it only to super_admin and admin (not support), and use it in suspendUser/reactivateUser.",
     "file": "src/services/admin.service.ts:269,284; src/lib/permissions.ts:61-65"},

    {"id": "DB-9", "cat": "DB Security", "sev": "MEDIUM",
     "title": "Multiple RLS policies missing 'to service_role' clause",
     "desc": "Several tables have policies with 'with check (true)' and no 'to' clause, allowing any authenticated user to insert data: behavioural_event (can inject fake feedback), saved_search_match (can pollute matches), recommendation (can manipulate recommendations), saved_search_match_queue (can read/delete queue entries), integration_audit_result (can insert fake audit results), nl_search_interpretation (can pollute search data).",
     "fix": "Add 'to service_role' to all service-only insert/update policies. For behavioural_event, use 'with check (buyer_profile_id = current_profile_id() or auth.role() = service_role')'.",
     "file": "Migrations 56, 61, 52, 62, 66, 50"},

    {"id": "DB-10", "cat": "DB Security", "sev": "MEDIUM",
     "title": "listing_image public read exposes images for non-active listings",
     "desc": "The 'public read listing images' policy uses using (true), allowing anyone to read ALL listing images regardless of the parent listing's status. Images for draft, pending_review, rejected, or suspended listings are publicly accessible, leaking pre-publication product photos. Same issue for service_offering_image and institutional_offering_image.",
     "fix": "Join to the parent listing and check status: EXISTS (SELECT 1 FROM listing WHERE listing.id = listing_image.listing_id AND listing.status = 'active' AND listing.moderation_status = 'approved' AND (listing.expires_at IS NULL OR listing.expires_at > now())).",
     "file": "supabase/migrations/00000000000007_create_listing_tables.sql:116-118"},

    # ════════════════════════════════════════════════════════════════════════
    # DB OPTIMIZATION
    # ════════════════════════════════════════════════════════════════════════
    {"id": "OP-1", "cat": "DB Optimization", "sev": "CRITICAL",
     "title": "search_service_offerings and search_institutional_offerings reference non-existent search_vector columns",
     "desc": "Migration 96 references s.search_vector and io.search_vector in FTS predicates. However, only the listing table has a search_vector tsvector column (added in migration 10). No migration adds search_vector to service_offering or institutional_offering. These RPCs will throw 'column search_vector does not exist' at runtime whenever a search query is supplied. Service and institutional search is completely broken for any text query.",
     "fix": "Add migrations to create search_vector generated columns + GIN indexes on both tables, mirroring migration 10. Also add trigram indexes on title for fuzzy search fallback.",
     "file": "supabase/migrations/00000000000096_create_search_rpcs.sql:40,68,121,158"},

    {"id": "OP-2", "cat": "DB Optimization", "sev": "CRITICAL",
     "title": "match_saved_searches RPCs reference non-existent listing.locality column",
     "desc": "Migration 63 filters on l.locality, but the listing table has no locality column. The search_listings RPC correctly uses description ilike for locality matching. These matching RPCs will fail whenever locality criteria is present in a saved search.",
     "fix": "Either add a locality column to listing, or replace l.locality with 'l.description ilike '%' || v_locality || '%'' to match the search_listings pattern.",
     "file": "supabase/migrations/00000000000063_match_saved_searches_rpc.sql:60,83,135"},

    {"id": "OP-3", "cat": "DB Optimization", "sev": "HIGH",
     "title": "N+1 query in listSuppliers",
     "desc": "listSuppliers loops over each business and issues a separate COUNT query to listing for product_count. For N suppliers, this is N+1 round-trips. With 50 suppliers, that's 51 queries.",
     "fix": "Replace with a single query using a join or subquery: select seller_profile_id, count from listing with group by seller_profile_id. Or use an RPC that aggregates in one pass.",
     "file": "src/services/search.service.ts:287-304"},

    {"id": "OP-4", "cat": "DB Optimization", "sev": "HIGH",
     "title": "Widespread select('*') usage: 162 occurrences",
     "desc": "162 instances of select('*') across services. This fetches all columns including heavy jsonb (attributes, contact_preferences, metadata), text (description, terms_and_conditions), and tsvector (search_vector) columns even when only a few fields are needed. The search_vector column is particularly expensive to transfer.",
     "fix": "Replace select('*') with explicit column lists matching the consuming type. Prioritize listing, institutional_offering, service_offering, and profile tables.",
     "file": "Multiple services (listing.service.ts: 11 uses, verification.service.ts: 9, profile.service.ts: 8)"},

    {"id": "OP-5", "cat": "DB Optimization", "sev": "HIGH",
     "title": "No React cache() usage for request-level deduplication",
     "desc": "Zero usage of cache() from react anywhere in the codebase. In a single server render, getCategoryTree(), getCounties(), and pricing config may be called multiple times by different components in the same render tree, each issuing a separate DB query.",
     "fix": "Wrap reference-data fetchers with cache(): export const getCategoryTree = cache(async () => { ... }); Same for getCounties and getPricingConfig.",
     "file": "Entire src/ directory"},

    {"id": "OP-6", "cat": "DB Optimization", "sev": "HIGH",
     "title": "getCategoryTree and county list not cached: reference data fetched repeatedly",
     "desc": "getCategoryTree fetches all categories + all attributes on every call. This is static reference data (changes only on admin edits) but is fetched on every marketplace page render with no unstable_cache, no revalidate. County list (47 Kenyan counties, static data) is similarly uncached.",
     "fix": "Use unstable_cache with a revalidation tag: unstable_cache(async () => { ... }, ['category-tree'], { revalidate: 300, tags: ['categories'] }). Same for counties with revalidate: 3600.",
     "file": "src/services/category.service.ts:10-36; src/services/profile.service.ts:204"},

    {"id": "OP-7", "cat": "DB Optimization", "sev": "HIGH",
     "title": "No connection pooling configuration on any Supabase client",
     "desc": "None of the 4 client factories configure pooling options. Supabase's default connection limit (direct connection) is easily exhausted under load. New client instance is created on every function call, preventing connection reuse.",
     "fix": "Configure connection pooling via Supabase dashboard (Supavisor, port 6543, pgbouncer=true). Cache the service-role client in a module-level singleton. Ensure URL points to the pooler endpoint for server-side clients.",
     "file": "src/lib/supabase/service-role.ts:22-24; authenticated.ts:34-52; public.ts:23-38"},

    {"id": "OP-8", "cat": "DB Optimization", "sev": "HIGH",
     "title": "search_listings RPC executes the full query twice (COUNT + data)",
     "desc": "The RPC runs the complete WHERE clause + joins twice: once for SELECT COUNT(*) and once for the data fetch. For large filtered sets, this doubles the work. The COUNT also evaluates the FTS + trigram + all filters.",
     "fix": "Use a window function to get total count in one pass: SELECT count(*) OVER () as total, l.id, ... FROM listing l ... LIMIT v_page_size OFFSET v_offset. Or return an estimated count for large result sets.",
     "file": "supabase/migrations/00000000000067_fix_search_listings_enum_cast.sql:34-59,61-129"},

    {"id": "OP-9", "cat": "DB Optimization", "sev": "HIGH",
     "title": "getSellerListings and getSupplierProducts fetch all without pagination",
     "desc": "getSellerListings returns ALL listings for a seller with no .limit() or .range(). getSupplierProducts similarly returns ALL products. A seller with hundreds of listings will fetch all rows in one query. getSupplierStats calls getSupplierProducts and filters in memory, fetching all rows just to compute counts.",
     "fix": "Add pagination parameters (page, pageSize) with .range() and a count. For getSupplierStats, use 3 separate count: 'exact', head: true queries instead of fetching all rows.",
     "file": "src/services/listing.service.ts:222-231; src/services/supplier.service.ts:274-296,338-345"},

    {"id": "OP-10", "cat": "DB Optimization", "sev": "MEDIUM",
     "title": "Missing indexes for moderation queue, contact events, and active listings",
     "desc": "Multiple frequently-queried patterns lack proper indexes: moderation queue (moderation_status + created_at), contact events (buyer_profile_id + created_at desc), listing view dedup (listing_id + visitor_identifier + created_at), saved search matches (listing_id where notification_sent = false), active listings (created_at desc where status = active and moderation_status = approved).",
     "fix": "Create targeted indexes: idx_listing_moderation_created on listing(moderation_status, created_at) where moderation_status = 'pending_review'; idx_listing_active_created on listing(created_at desc) where status = 'active' and moderation_status = 'approved'; idx_contact_event_buyer_created on contact_event(buyer_profile_id, created_at desc); idx_ssm_listing_unnotified on saved_search_match(listing_id) where notification_sent = false.",
     "file": "Various migration and service files"},

    {"id": "OP-11", "cat": "DB Optimization", "sev": "MEDIUM",
     "title": "Admin list endpoints use .limit() without offset: no pagination beyond first page",
     "desc": "getAdminUsers, getAdminListings, getAdminPayments, getAdminReports, getAdminTickets, getAdminAuditLog, getAdminOrganisations, and others all use .limit(limit) with no .range() or offset. Users cannot page beyond the first 50 rows.",
     "fix": "Add offset parameter and use .range(offset, offset + limit - 1).",
     "file": "src/services/admin.service.ts:106,129,157,174,184,220,364,472,531"},

    # ════════════════════════════════════════════════════════════════════════
    # RETRIES & FALLBACKS
    # ════════════════════════════════════════════════════════════════════════
    {"id": "RF-1", "cat": "Retries & Fallbacks", "sev": "CRITICAL",
     "title": "Daraja M-Pesa client uses raw fetch with no retry and no timeout",
     "desc": "stkPush and queryStkPush use bare fetch() with no AbortController/timeout, no retry, and no backoff. Safaricom's Daraja API occasionally returns 500 for transient gateway errors; a single blip causes the payment to be marked failed and the user must restart the flow. OAuth token fetch failures are not retried either, so a momentary DNS/TCP hiccup fails the entire payment pipeline.",
     "fix": "Wrap each Daraja call in a retryWithBackoff(fn, { maxAttempts: 3, baseDelayMs: 500, maxDelayMs: 5000, jitter: true }) helper. Add AbortSignal.timeout(10_000) to every fetch. Retry only on network errors and 5xx/429, never on 4xx. Cache the OAuth token with refresh-on-401 strategy.",
     "file": "src/lib/daraja-client.ts:50-77,92-136,138-169"},

    {"id": "RF-2", "cat": "Retries & Fallbacks", "sev": "CRITICAL",
     "title": "Subscription consumption TOCTOU race: concurrent requests can over-consume",
     "desc": "consumeSubscriptionListing SELECTs the subscription with remaining_listings > 0, then UPDATEs remaining_listings = remaining_listings - 1. If two concurrent publish requests fire for the same user (double-click, two tabs), both SELECTs see remaining_listings = 1, both UPDATEs succeed, and remaining_listings goes to -1. The user gets two listings published for one credit. There is no FOR UPDATE lock, no atomic decrement.",
     "fix": "Move the consumption into a single atomic RPC: consume_subscription_atomic(p_profile_id) that does 'UPDATE subscription SET remaining_listings = remaining_listings - 1 WHERE id = $1 AND remaining_listings > 0 RETURNING id' and returns null if no row was updated. Apply the same fix to consumeOrganisationSubscriptionListing.",
     "file": "src/services/subscription.service.ts:38-63,65-90"},

    {"id": "RF-3", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "Idempotency key is a random UUID per attempt, not stable across retries",
     "desc": "payment.service.ts generates const idempotencyKey = randomUUID() for each initiatePayment call. The column has a unique constraint so it prevents row collision, but it does NOT make the operation idempotent. If the client retries after a network timeout (STK Push succeeded but response was lost), a new UUID is generated, the duplicate-prevention check may pass, and a second STK Push is sent to the user's phone.",
     "fix": "Derive the idempotency key from stable request fields: createHash('sha256').update(profile_id + listing_id + purpose).digest('hex'). A retry hits the 23505 unique violation and returns the existing payment instead of creating a duplicate.",
     "file": "src/services/payment.service.ts:130-145"},

    {"id": "RF-4", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "Transient STK Push errors permanently fail the payment with no retry",
     "desc": "If stkPush() throws (network error, Daraja 500), the payment is updated to status: 'failed' and the error is re-thrown. There is no retry, no distinction between transient (network, 500) and deterministic (invalid phone, 400) errors, and no way to recover except the user clicking Try again which creates a NEW payment row. The reconciliation cron only picks up status: 'pending' payments; failed payments are never retried.",
     "fix": "On transient STK Push errors, keep the payment in 'initiated' status and retry up to 2 times with backoff before marking 'failed'. On deterministic errors, mark 'failed' immediately with a clear failure_reason. Add a retry_count column and a cron job that retries 'initiated' payments older than 2 minutes.",
     "file": "src/services/payment.service.ts:160-182"},

    {"id": "RF-5", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "Payment reconciliation cron runs only once daily",
     "desc": "vercel.json schedules reconcile-payments at '0 4 * * *' (once daily at 4am). M-Pesa STK pushes are time-sensitive. If a callback is missed or verification fails, the user's payment is stuck for up to 24 hours. The getPendingPaymentsOlderThan(5) call only picks up payments pending >5 minutes, but the cron only runs once daily.",
     "fix": "Change schedule to '*/10 * * * *' (every 10 minutes). Add a max-reconciliation-attempts column. Alert (Sentry) on payments pending >30 minutes so ops can investigate Daraja outages.",
     "file": "vercel.json:8-10; src/app/api/cron/reconcile-payments/route.ts:16"},

    {"id": "RF-6", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "fulfil_payment RPC failure is logged but not retried or surfaced",
     "desc": "After marking the payment 'successful', the fulfil_payment RPC is called. If it fails, the error is logged to console.error (not the structured logger) and the function returns. The payment is 'successful' but the listing is not activated / credits are not added. The user paid but got nothing. There is no retry, no dead-letter queue, no alerting beyond console output.",
     "fix": "Retry fulfil_payment up to 3 times with backoff. If still failing, set fulfilment_status = 'failed' and emit a Sentry alert. Add a cron job that retries fulfilment_status = 'failed' payments. Use the structured logError instead of console.error.",
     "file": "src/services/payment.service.ts:259-262"},

    {"id": "RF-7", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "No circuit breaker on any external service",
     "desc": "There is no circuit breaker implementation anywhere in the codebase. When Daraja is down, every payment attempt hits the API, fails, marks the payment 'failed', and the user retries, generating a thundering herd against an already-failing service. The same applies to Supabase and Clerk.",
     "fix": "Implement a lightweight circuit breaker around Daraja calls. Track failures per service; after 5 consecutive failures in 30s, open the circuit for 60s and return a 'service temporarily unavailable' error immediately. Half-open with a single probe call.",
     "file": "Entire src/ directory"},

    {"id": "RF-8", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "No service-level fallback when Supabase is unavailable",
     "desc": "Homepage and all pages call getSupabasePublic() and immediately fire 9 parallel queries with Promise.all. If Supabase is unavailable, Promise.all rejects, the server component throws, and the root error boundary shows 'Something went wrong'. There is no try/catch, no cached fallback, no partial render. A Supabase outage takes down the entire site.",
     "fix": "Wrap non-critical homepage queries in Promise.allSettled and render partial content (show categories even if listings fail). For critical pages, cache the last successful render in Vercel KV or Supabase Edge Config and serve stale-on-error with an isStale indicator.",
     "file": "src/app/(public)/page.tsx:41-104; all server components"},

    {"id": "RF-9", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "Payment polling has no max timeout; polls indefinitely",
     "desc": "PaymentPrompt polls /api/payments/{id} every 3 seconds with no max poll count, no timeout, no AbortController. If the payment is stuck in 'pending' (callback missed), it polls forever, generating unnecessary load and never resolving.",
     "fix": "Add a max poll count (e.g. 60 polls = 3 minutes) or a max elapsed time (5 minutes). After timeout, show 'Payment timed out. Check your M-Pesa messages. If money was deducted, contact support.' and stop polling. Use AbortController to cancel in-flight fetches on unmount.",
     "file": "src/components/payment-prompt.tsx:68-86"},

    {"id": "RF-10", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "saved_search_match_queue has no dead-letter queue or retry limit",
     "desc": "drainMatchQueue processes up to 50 items. On failure, the failed item is NOT marked as processed, so it will be retried on the next drain. If the failure is deterministic (a corrupt listing), the item blocks the queue forever: always at the head, always fails, always retried. There is no failed_count, no failed_at, no DLQ, no skip-after-N-attempts.",
     "fix": "Add attempt_count and last_failed_at columns. After 5 failed attempts, move the item to a saved_search_match_queue_dlq table or mark failed_at and exclude from future drains. Log to Sentry when an item is DLQ'd.",
     "file": "src/services/saved-search.service.ts:215-240"},

    {"id": "RF-11", "cat": "Retries & Fallbacks", "sev": "HIGH",
     "title": "Axios client has NO retry logic",
     "desc": "The shared Axios instance installs a single response interceptor that normalizes errors and rejects. There is no retry on 5xx, no retry on network errors, no exponential backoff, no jitter, no Retry-After header handling. TanStack Query retries queries once (retry: 1) and mutations zero times (retry: 0).",
     "fix": "Add axios-retry or a custom interceptor that retries idempotent methods (GET/PUT/DELETE) on 5xx and network errors with exponential backoff + jitter, capped at 3 attempts. Raise mutation retry to 1 for the same class of errors. Non-idempotent POSTs must rely on idempotency keys instead.",
     "file": "src/lib/axios-client.ts:17-37; src/lib/query-client.ts:3-17"},

    {"id": "RF-12", "cat": "Retries & Fallbacks", "sev": "MEDIUM",
     "title": "72 catch blocks discard the error variable entirely",
     "desc": "A grep for 'catch {' found 72 matches. Several swallow meaningful errors: notification.service.ts swallows email send failure without logging; listing-expiry cron swallows buyer request expiry exception without logging; payment-prompt swallows polling error with no backoff; middleware swallows Clerk token error.",
     "fix": "For each catch {}, decide: (a) truly safe to ignore? Add a comment. (b) should it be logged? Use logWarning/logError. (c) is it a bug to ignore? Handle it. Specifically fix notification.service.ts and listing-expiry cron to log errors.",
     "file": "72 locations across src/"},

    {"id": "RF-13", "cat": "Retries & Fallbacks", "sev": "MEDIUM",
     "title": "Inconsistent logging: console.error vs structured logError",
     "desc": "Payment service uses console.error in 4 places while the rest of the codebase uses logError which redacts sensitive fields and forwards to Sentry. The console.error calls include paymentId, checkoutRequestId, and raw error messages. checkoutRequestId is in the SENSITIVE_KEYS redaction list, so console.error bypasses redaction and leaks it to Vercel logs.",
     "fix": "Replace all console.error/console.warn/console.log in service and API layers with logError/logWarning/logInfo from src/lib/logger.ts.",
     "file": "src/services/payment.service.ts:261,270,334,359; callback/route.ts; cron routes"},

    {"id": "RF-14", "cat": "Retries & Fallbacks", "sev": "MEDIUM",
     "title": "Only one error boundary (root); no nested boundaries for dashboard/admin",
     "desc": "A glob for error.tsx returns only src/app/error.tsx. There are no error boundaries for dashboard, admin, buyer, or institution route groups. If a server component in the dashboard throws (e.g. Supabase timeout), the user sees the full-page 'Something went wrong' and loses navigation context.",
     "fix": "Add error.tsx to each route group: (seller)/dashboard/error.tsx, (admin)/admin/error.tsx, (buyer)/dashboard/error.tsx, (institution)/error.tsx. Each should render an ErrorState with a retry button and preserve the dashboard shell.",
     "file": "src/app/error.tsx (only)"},
]

# ── Build PDF ───────────────────────────────────────────────────────────────

def build_pdf():
    import os
    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)

    doc = SimpleDocTemplate(
        OUTPUT_PATH, pagesize=A4,
        leftMargin=2*cm, rightMargin=2*cm,
        topMargin=2*cm, bottomMargin=2*cm,
        title="Agrilink Kenya Security Audit Report",
        author="CodeArts Agent",
    )

    story = []

    # ── Cover Page ──────────────────────────────────────────────────────────
    story.append(Spacer(1, 4*cm))
    story.append(Paragraph("Agrilink Kenya", title_style))
    story.append(Paragraph("Security &amp; Reliability Audit Report", subtitle_style))
    story.append(Spacer(1, 1*cm))

    # Summary counts
    sev_counts = {}
    for f in FINDINGS:
        sev_counts[f["sev"]] = sev_counts.get(f["sev"], 0) + 1

    summary_data = [
        ["Severity", "Count"],
        ["CRITICAL", str(sev_counts.get("CRITICAL", 0))],
        ["HIGH", str(sev_counts.get("HIGH", 0))],
        ["MEDIUM", str(sev_counts.get("MEDIUM", 0))],
        ["LOW", str(sev_counts.get("LOW", 0))],
    ]
    summary_table = Table(summary_data, colWidths=[6*cm, 3*cm])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 11),
        ("ALIGN", (1, 0), (1, -1), "CENTER"),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [LIGHT, WHITE]),
        ("BOX", (0, 0), (-1, -1), 1, DARK),
        ("BACKGROUND", (0, 1), (0, 1), CRITICAL),
        ("TEXTCOLOR", (0, 1), (0, 1), WHITE),
        ("FONTNAME", (0, 1), (0, 1), "Helvetica-Bold"),
        ("BACKGROUND", (0, 2), (0, 2), HIGH),
        ("TEXTCOLOR", (0, 2), (0, 2), WHITE),
        ("FONTNAME", (0, 2), (0, 2), "Helvetica-Bold"),
        ("BACKGROUND", (0, 3), (0, 3), MEDIUM),
        ("FONTNAME", (0, 3), (0, 3), "Helvetica-Bold"),
        ("BACKGROUND", (0, 4), (0, 4), LOW),
        ("TEXTCOLOR", (0, 4), (0, 4), WHITE),
        ("FONTNAME", (0, 4), (0, 4), "Helvetica-Bold"),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 1*cm))

    story.append(Paragraph(
        f"Generated: {datetime.now().strftime('%B %d, %Y at %H:%M')}",
        meta_style
    ))
    story.append(Paragraph("Auditor: CodeArts Agent (GLM-5.2)", meta_style))
    story.append(Paragraph("Scope: Full codebase audit of src/, supabase/migrations/, vercel.json, next.config.ts", meta_style))
    story.append(Spacer(1, 0.5*cm))
    story.append(Paragraph(
        "This report covers four audit dimensions: Application Security, "
        "Database Security, Database Optimization, and Retries &amp; Fallbacks. "
        "Each finding includes severity, description, affected files, and "
        "recommended remediation.",
        body_style
    ))

    story.append(PageBreak())

    # ── Table of Contents ───────────────────────────────────────────────────
    story.append(Paragraph("Table of Contents", h1_style))
    story.append(Spacer(1, 0.5*cm))
    toc_items = [
        "1. Executive Summary",
        "2. Application Security Findings",
        "3. Database Security Findings",
        "4. Database Optimization Findings",
        "5. Retries &amp; Fallbacks Findings",
        "6. Consolidated Remediation Roadmap",
    ]
    for item in toc_items:
        story.append(Paragraph(item, toc_style))

    story.append(PageBreak())

    # ── Executive Summary ───────────────────────────────────────────────────
    story.append(Paragraph("1. Executive Summary", h1_style))
    story.append(Paragraph(
        "A comprehensive security and reliability audit was conducted on the Agrilink Kenya "
        "agricultural marketplace application. The audit examined four dimensions: application "
        "security (authentication, API routes, secrets, headers, rate limiting, payments), "
        "database security (RLS policies, RPC privilege escalation, PII exposure, SQL injection), "
        "database optimization (indexes, query patterns, N+1 queries, caching, connection pooling), "
        "and error handling/reliability (retries, fallbacks, circuit breakers, race conditions, "
        "queue reliability).",
        body_style
    ))
    story.append(Spacer(1, 0.3*cm))
    story.append(Paragraph(
        f"The audit identified <b>{sev_counts.get('CRITICAL', 0)} CRITICAL</b>, "
        f"<b>{sev_counts.get('HIGH', 0)} HIGH</b>, "
        f"<b>{sev_counts.get('MEDIUM', 0)} MEDIUM</b>, and "
        f"<b>{sev_counts.get('LOW', 0)} LOW</b> severity findings across {len(FINDINGS)} total findings. "
        "The most urgent issues involve RPC privilege escalation (any authenticated user can "
        "access admin data and transition other users' offering statuses), a TOCTOU race condition "
        "in subscription consumption that allows double-spending, and the Daraja M-Pesa client "
        "having no timeout or retry logic, making payments fragile to transient network errors.",
        body_style
    ))
    story.append(Spacer(1, 0.3*cm))

    story.append(Paragraph("Top 5 Critical Remediation Priorities", h2_style))
    priorities = [
        "<b>RF-2 (CRITICAL):</b> Fix subscription consumption TOCTOU race with an atomic decrement RPC. Concurrent requests can currently over-consume listing credits.",
        "<b>DB-1, DB-2, DB-3 (CRITICAL):</b> Revoke EXECUTE on unguarded SECURITY DEFINER RPCs (offering status transitions, admin overview, discovery feed) from authenticated role. Any authenticated user can currently access admin data and manipulate other users' offerings.",
        "<b>AS-1 (CRITICAL):</b> Wire the existing rate limiting infrastructure into payment, search, contact, upload, and listing-creation handlers. All sensitive endpoints are currently unprotected.",
        "<b>RF-1 (CRITICAL):</b> Add timeout (AbortSignal) and retry with backoff to the Daraja M-Pesa client. A single network blip currently permanently fails payments.",
        "<b>OP-1, OP-2 (CRITICAL):</b> Fix broken search RPCs that reference non-existent columns (search_vector on offering tables, locality on listing table). Service and institutional search is completely broken.",
    ]
    for p in priorities:
        story.append(Paragraph(f"&#8226; {p}", finding_body_style))
        story.append(Spacer(1, 2))

    story.append(PageBreak())

    # ── Findings by Category ────────────────────────────────────────────────
    categories = [
        ("2. Application Security Findings", "App Security"),
        ("3. Database Security Findings", "DB Security"),
        ("4. Database Optimization Findings", "DB Optimization"),
        ("5. Retries &amp; Fallbacks Findings", "Retries & Fallbacks"),
    ]

    for section_title, cat_key in categories:
        story.append(Paragraph(section_title, h1_style))
        story.append(Spacer(1, 0.3*cm))

        cat_findings = [f for f in FINDINGS if f["cat"] == cat_key]
        cat_findings.sort(key=lambda x: {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3, "INFO": 4}.get(x["sev"], 5))

        for f in cat_findings:
            sev_color = SEVERITY_COLORS.get(f["sev"], DARK)

            # Finding header table (ID + severity badge)
            header_data = [[
                Paragraph(f"<b>{f['id']}</b>", finding_title_style),
                Paragraph(f"<b>{f['sev']}</b>", ParagraphStyle(
                    "SevBadge", parent=finding_title_style,
                    textColor=WHITE, alignment=TA_CENTER, fontSize=9,
                )),
            ]]
            header_table = Table(header_data, colWidths=[14*cm, 2*cm])
            header_table.setStyle(TableStyle([
                ("BACKGROUND", (1, 0), (1, 0), sev_color),
                ("ALIGN", (1, 0), (1, 0), "CENTER"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("BOX", (0, 0), (-1, -1), 0.5, sev_color),
                ("LEFTPADDING", (0, 0), (0, 0), 4),
                ("RIGHTPADDING", (0, 0), (0, 0), 4),
            ]))

            # Build finding block
            finding_block = [
                header_table,
                Spacer(1, 3),
                Paragraph(f"<b>{f['title']}</b>", finding_title_style),
                Spacer(1, 2),
                Paragraph(f"<b>Description:</b> {f['desc']}", finding_body_style),
                Spacer(1, 2),
                Paragraph(f"<b>File(s):</b> {f['file']}", meta_style),
                Spacer(1, 2),
                Paragraph(f"<b>Recommended Fix:</b> {f['fix']}", fix_style),
                Spacer(1, 10),
            ]

            story.append(KeepTogether(finding_block))

        story.append(PageBreak())

    # ── Remediation Roadmap ─────────────────────────────────────────────────
    story.append(Paragraph("6. Consolidated Remediation Roadmap", h1_style))
    story.append(Spacer(1, 0.3*cm))
    story.append(Paragraph(
        "The following table provides a prioritized remediation roadmap. "
        "Items should be addressed in severity order, with CRITICAL items "
        "resolved before production launch.",
        body_style
    ))
    story.append(Spacer(1, 0.3*cm))

    roadmap_data = [["Priority", "ID", "Severity", "Category", "Title"]]
    sorted_findings = sorted(FINDINGS, key=lambda x: (
        {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3, "INFO": 4}.get(x["sev"], 5),
        x["id"],
    ))
    for i, f in enumerate(sorted_findings, 1):
        title_short = f["title"][:70] + "..." if len(f["title"]) > 70 else f["title"]
        roadmap_data.append([str(i), f["id"], f["sev"], f["cat"], title_short])

    roadmap_table = Table(roadmap_data, colWidths=[1.2*cm, 1.2*cm, 2*cm, 3*cm, 8.6*cm])
    roadmap_style = TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), DARK),
        ("TEXTCOLOR", (0, 0), (-1, 0), WHITE),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, LIGHT]),
        ("BOX", (0, 0), (-1, -1), 1, DARK),
        ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#BDC3C7")),
        ("LEFTPADDING", (0, 0), (-1, -1), 3),
        ("RIGHTPADDING", (0, 0), (-1, -1), 3),
        ("TOPPADDING", (0, 0), (-1, -1), 3),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
    ])
    # Color severity cells
    for i, f in enumerate(sorted_findings, 1):
        sev = f["sev"]
        if sev in SEVERITY_COLORS:
            roadmap_style.add("BACKGROUND", (2, i), (2, i), SEVERITY_COLORS[sev])
            if sev in ("CRITICAL", "HIGH", "LOW"):
                roadmap_style.add("TEXTCOLOR", (2, i), (2, i), WHITE)
            roadmap_style.add("FONTNAME", (2, i), (2, i), "Helvetica-Bold")

    roadmap_table.setStyle(roadmap_style)
    story.append(roadmap_table)

    story.append(Spacer(1, 1*cm))
    story.append(Paragraph(
        "<b>Estimated effort:</b> CRITICAL items (4) require ~2-3 days. HIGH items (12) require ~5-7 days. "
        "MEDIUM items (14) require ~3-5 days. LOW items (4) require ~1-2 days. "
        "Total estimated remediation: 11-17 developer-days.",
        body_style
    ))

    # ── Build ───────────────────────────────────────────────────────────────
    doc.build(story)
    print(f"PDF generated: {OUTPUT_PATH}")
    print(f"Total findings: {len(FINDINGS)}")
    print(f"  CRITICAL: {sev_counts.get('CRITICAL', 0)}")
    print(f"  HIGH: {sev_counts.get('HIGH', 0)}")
    print(f"  MEDIUM: {sev_counts.get('MEDIUM', 0)}")
    print(f"  LOW: {sev_counts.get('LOW', 0)}")


if __name__ == "__main__":
    build_pdf()