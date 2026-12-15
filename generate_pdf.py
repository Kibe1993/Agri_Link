"""Generate a comprehensive technical documentation PDF for Agrilink Kenya."""
from fpdf import FPDF
from datetime import datetime


class DocPDF(FPDF):
    def header(self):
        if self.page_no() == 1:
            return
        self.set_font("Helvetica", "B", 9)
        self.set_text_color(120, 130, 125)
        self.cell(0, 6, "Agrilink Kenya - Technical Documentation", align="L")
        self.ln(4)
        self.set_draw_color(200, 205, 200)
        self.line(self.l_margin, self.get_y(), self.w - self.r_margin, self.get_y())
        self.ln(6)
        self.set_text_color(0, 0, 0)

    def footer(self):
        self.set_y(-12)
        self.set_font("Helvetica", "I", 8)
        self.set_text_color(140, 145, 140)
        self.cell(0, 8, f"Page {self.page_no()}  |  Generated {datetime.now().strftime('%Y-%m-%d %H:%M')}", align="C")
        self.set_text_color(0, 0, 0)

    def h1(self, text):
        self.ln(4)
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 18)
        self.set_text_color(23, 76, 60)
        self.multi_cell(0, 10, text)
        self.set_draw_color(23, 76, 60)
        self.line(self.l_margin, self.get_y(), self.w - self.r_margin, self.get_y())
        self.ln(6)
        self.set_text_color(0, 0, 0)

    def h2(self, text):
        self.ln(4)
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 13)
        self.set_text_color(40, 90, 75)
        self.multi_cell(0, 8, text)
        self.ln(2)
        self.set_text_color(0, 0, 0)

    def h3(self, text):
        self.ln(2)
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 11)
        self.set_text_color(60, 70, 65)
        self.multi_cell(0, 7, text)
        self.set_text_color(0, 0, 0)

    def body(self, text):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 10)
        self.multi_cell(0, 5.5, text)
        self.ln(1)

    def bullet(self, text):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "", 10)
        self.multi_cell(0, 5.5, "- " + text)
        self.ln(0.5)

    def code(self, text):
        self.set_x(self.l_margin)
        text = (text.replace("├", "|").replace("└", "+").replace("─", "-")
                    .replace("│", "|").replace("┌", "+").replace("┐", "+")
                    .replace("┘", "+").replace("┤", "+").replace("┴", "+")
                    .replace("┬", "+").replace("┼", "+").replace("→", "->")
                    .replace("▼", "v").replace("•", "-"))
        self.set_font("Courier", "", 8.5)
        self.set_fill_color(245, 245, 240)
        self.set_text_color(40, 40, 40)
        self.multi_cell(0, 4.5, text, fill=True)
        self.ln(2)
        self.set_text_color(0, 0, 0)

    def table(self, headers, rows, col_widths=None):
        if col_widths is None:
            n = len(headers)
            avail = self.w - self.l_margin - self.r_margin
            col_widths = [avail / n] * n
        # header
        self.set_font("Helvetica", "B", 9)
        self.set_fill_color(23, 76, 60)
        self.set_text_color(255, 255, 255)
        for i, h in enumerate(headers):
            self.cell(col_widths[i], 7, h, border=1, fill=True, align="L")
        self.ln()
        # rows
        self.set_font("Helvetica", "", 8.5)
        self.set_text_color(0, 0, 0)
        self.set_fill_color(250, 250, 248)
        for r, row in enumerate(rows):
            fill = (r % 2 == 0)
            max_h = 7
            # estimate height
            for i, c in enumerate(row):
                lines = max(1, int(len(str(c)) * self.get_string_width("x") / col_widths[i]) + 1)
                max_h = max(max_h, lines * 5)
            x_start = self.get_x()
            y_start = self.get_y()
            for i, c in enumerate(row):
                self.set_xy(x_start + sum(col_widths[:i]), y_start)
                self.multi_cell(col_widths[i], 5, str(c), border=1, fill=fill, align="L")
            self.set_xy(self.l_margin, y_start + max_h)
        self.ln(2)


pdf = DocPDF(format="A4")
pdf.set_auto_page_break(auto=True, margin=18)
pdf.add_page()

# Cover
pdf.ln(40)
pdf.set_font("Helvetica", "B", 34)
pdf.set_text_color(23, 76, 60)
pdf.cell(0, 16, "Agrilink Kenya", align="C")
pdf.ln(18)
pdf.set_font("Helvetica", "", 14)
pdf.set_text_color(90, 100, 95)
pdf.cell(0, 8, "Comprehensive Technical Documentation", align="C")
pdf.ln(8)
pdf.cell(0, 8, "Architecture, Stack & End-to-End Pipelines", align="C")
pdf.ln(20)
pdf.set_draw_color(23, 76, 60)
pdf.line(pdf.l_margin + 40, pdf.get_y(), pdf.w - pdf.r_margin - 40, pdf.get_y())
pdf.ln(10)
pdf.set_font("Helvetica", "", 11)
pdf.set_text_color(80, 85, 80)
pdf.cell(0, 6, f"Generated: {datetime.now().strftime('%B %d, %Y')}", align="C")
pdf.ln(6)
pdf.cell(0, 6, "Repository: github.com/Kibe1993/Agri_Link", align="C")
pdf.ln(6)
pdf.cell(0, 6, "Framework: Next.js 16  |  Backend: Supabase  |  Auth: Clerk  |  Payments: Daraja M-Pesa", align="C")
pdf.set_text_color(0, 0, 0)

# Table of contents
pdf.add_page()
pdf.h1("Table of Contents")
toc = [
    "1. Executive Summary",
    "2. Project Structure",
    "3. Technology Stack",
    "4. Application Routes & Pages",
    "5. Components",
    "6. Services (Business Logic)",
    "7. Library Utilities",
    "8. Database Schema",
    "9. API Routes",
    "10. Cron Jobs & Scheduled Functions",
    "11. Authentication Model",
    "12. Payment Pipeline (Daraja M-Pesa STK Push)",
    "13. Search Pipeline",
    "14. Build & Deployment Pipeline",
    "15. PWA Configuration",
    "16. Environment Variables",
    "17. End-to-End Request Lifecycle",
    "18. Security & Row-Level Security",
    "19. Design System",
    "20. Discovery Intelligence Workstream",
    "21. Remediation Status (10-Phase Audit + R1-R4)",
]
for t in toc:
    pdf.body(t)

# 1. Executive Summary
pdf.add_page()
pdf.h1("1. Executive Summary")
pdf.body(
    "Agrilink Kenya is a production-ready agricultural marketplace Progressive Web App (PWA) "
    "that connects Kenyan farmers (sellers) with buyers through listings, search, buyer requests, "
    "and M-Pesa payments. The application is built on Next.js 16 with the App Router and deploys "
    "on Vercel's Hobby plan."
)
pdf.body(
    "The product follows a public-browsing-first model: the marketplace, listing details, seller "
    "profiles, and buyer requests are publicly accessible without authentication. Login (via Clerk) "
    "is required only to post a listing, to reveal a seller's phone number, and to access seller/buyer "
    "dashboards. The first release supports discovery and communication only - no escrow, no delivery "
    "logistics, no in-app messaging; those arrive in later phases."
)
pdf.body(
    "The project has undergone a comprehensive 10-phase audit-and-remediation effort (48 findings "
    "resolved, 111 tasks) followed by a discovery_intel capability workstream (10 phases, 121 tasks) "
    "and a post-audit remediation (R1-R4, fixing schema drift, dead env vars, empty audit triggers, "
    "and false-confidence tests). 69 migrations are applied to production Supabase. 199 unit tests pass."
)
pdf.h3("Core Capabilities")
for b in [
    "Browse marketplace with full-text + fuzzy search, filters, sorting, and pagination.",
    "View listing details (photos, description, specs, price, location, seller name) publicly.",
    "7-step listing creation wizard with image upload and category-specific attributes.",
    "M-Pesa STK Push payment for listing fees, featured upgrades, renewals, and credit purchases.",
    "Buyer 'wanted' requests (buyer_request) feed with pause/fulfill/renew lifecycle.",
    "Seller dashboards: listings, payments, credits, performance, notifications.",
    "Admin moderation queue, user management, payment monitoring, audit log.",
    "PWA: installable, offline shell, service worker with private-data exclusion.",
]:
    pdf.bullet(b)

# 2. Project Structure
pdf.add_page()
pdf.h1("2. Project Structure")
pdf.body("The codebase lives under src/ and contains 500+ files. 69 SQL migrations define the database schema, RLS policies, PL/pgSQL RPCs, and seed data.")
pdf.code(
    "\n"
    "├── public/                  # Static assets, PWA manifest, service worker, icons\n"
    "├── scripts/                 # audit-ui-alignment.ts, verify-link-integrity.ts, seed-data.mjs\n"
    "├── src/\n"
    "│   ├── app/                 # Next.js App Router (pages, layouts, api routes)\n"
    "│   │   ├── (public)/        # Public route group\n"
    "│   │   ├── (auth)/          # Sign-in/sign-up route group\n"
    "│   │   ├── (seller)/        # Seller dashboard route group\n"
    "│   │   ├── (buyer)/         # Buyer dashboard route group\n"
    "│   │   ├── (admin)/         # Admin-only route group\n"
    "│   │   ├── onboarding/      # Profile completion wizard\n"
    "│   │   ├── api/             # 80+ API route handlers\n"
    "│   │   ├── layout.tsx\n"
    "│   │   └── globals.css\n"
    "│   ├── components/          # 30+ React components\n"
    "│   ├── services/            # 21 server-side business-logic modules\n"
    "│   ├── lib/                 # Utilities + supabase/ clients + audit/ runners\n"
    "│   ├── schemas/             # Zod schemas\n"
    "│   ├── types/               # Type definition files\n"
    "│   ├── styles/tokens.css    # Design tokens\n"
    "│   └── middleware.ts        # Clerk + Supabase middleware\n"
    "├── supabase/migrations/     # 69 SQL migration files\n"
    "├── tests/                   # unit/ + integration/ + e2e/ + route/ + sw/\n"
    "├── package.json\n"
    "├── vercel.json              # Cron jobs config\n"
    "├── next.config.ts\n"
    "├── tsconfig.json\n"
    "├── eslint.config.mjs\n"
    "├── AGENTS.md                # Project conventions\n"
    "└── .env.example"
)

# 3. Tech Stack
pdf.add_page()
pdf.h1("3. Technology Stack")
pdf.body("Each layer of the stack and the role it plays in the application:")

pdf.h3("Frontend")
pdf.table(
    ["Technology", "Role"],
    [
        ["Next.js 16.5.1 (App Router)", "Page rendering, API routes, server components, SSR/SSG, image optimization"],
        ["React 19.3.1", "UI component model and client-side interactivity"],
        ["TypeScript 5 (strict)", "Type safety across the entire codebase; no `any` allowed"],
        ["CSS Modules + design tokens", "Scoped styling; no Tailwind. Tokens in styles/tokens.css"],
        ["TanStack React Query 5", "Client-side data fetching, caching, and mutations"],
        ["React Hook Form + Zod", "Form state management and runtime schema validation"],
        ["Axios", "HTTP client with interceptors (lib/axios-client.ts)"],
        ["Lucide React", "Icon library"],
    ],
    col_widths=[60, 120],
)

pdf.h3("Backend & Data")
pdf.table(
    ["Technology", "Role"],
    [
        ["Supabase (PostgreSQL)", "Primary database, storage buckets, and RLS-enforced queries"],
        ["Supabase SSR client", "Server-side data access with anon key + RLS in SSR context"],
        ["Supabase service role", "Server-only operations that bypass RLS (admin, webhooks, cron)"],
        ["PostGIS", "Geographic radius search (ST_DWithin) on listing.geo_point + geographical_entity"],
        ["pg_trgm extension", "Trigram fuzzy search on listing titles"],
        ["pgcrypto extension", "UUID generation for primary keys"],
        ["PostgreSQL FTS", "Full-text search via tsvector search_vector column + GIN index"],
        ["PL/pgSQL RPCs", "search_listings, recommend_listings, get_discovery_feed, match_*_saved_search, transition_listing_status, consume_credit_atomic, etc."],
    ],
    col_widths=[60, 120],
)

pdf.h3("Auth & Payments")
pdf.table(
    ["Technology", "Role"],
    [
        ["Clerk v7", "Authentication, session management, sign-in/sign-up UI, role metadata"],
        ["Svix", "Webhook signature verification for Clerk webhooks"],
        ["Daraja M-Pesa (custom client)", "Safaricom STK Push payments: OAuth, STK push, callback query"],
    ],
    col_widths=[60, 120],
)

pdf.h3("Infrastructure & Tooling")
pdf.table(
    ["Technology", "Role"],
    [
        ["Vercel (Hobby plan)", "Hosting, edge runtime, scheduled cron jobs (max 2, once-daily)"],
        ["ESLint 10", "Code linting"],
        ["Sentry v11 (@sentry/nextjs)", "Error monitoring + session replay; sentryWebpackPlugin conditional on SENTRY_AUTH_TOKEN"],
        ["Vitest 3.x", "Unit test framework (199 tests across 6 files)"],
        ["Playwright", "E2E test framework (workflow skeletons skip-gated pending local Supabase + Clerk test users)"],
        ["Next bundle analyzer", "Bundle size analysis when ANALYZE=true"],
    ],
    col_widths=[60, 120],
)

pdf.h3("Architectural Constraints (from AGENTS.md)")
for b in [
    "No Tailwind - CSS Modules only.",
    "No `any` type - strict TypeScript with noUncheckedIndexedAccess.",
    "No Redis, Upstash, MongoDB, Mongoose, or BullMQ - PostgreSQL only.",
    "Server Components by default; Client Components only when interactivity requires them.",
    "File naming: kebab-case with dot-notation (e.g., listing-card.tsx, daraja-client.ts).",
    "DB tables: snake_case. Env vars: SCREAMING_SNAKE_CASE.",
]:
    pdf.bullet(b)

# 4. Routes
pdf.add_page()
pdf.h1("4. Application Routes & Pages")
pdf.body("The App Router divides routes into public, login-gated, and admin-only groups.")

pdf.h3("Public Pages (no auth required)")
pdf.table(
    ["Route", "Purpose"],
    [
        ["/", "Homepage: hero, category grid, featured & recent listings"],
        ["/marketplace", "Search listings with filters + pagination"],
        ["/marketplace/[category]", "Category page with subcategory navigation"],
        ["/listings/[slug]", "Listing detail (phone revealed only to logged-in users)"],
        ["/sellers/[profileId]", "Seller public profile with their listings"],
        ["/buyer-requests", "Public feed of buyer 'wanted' requests"],
        ["/about, /how-it-works, /pricing, /contact, /safety, /terms, /privacy, /help", "Info pages (shared InfoPage component)"],
        ["/offline", "PWA offline fallback"],
        ["/sign-in, /sign-up", "Clerk authentication pages"],
    ],
    col_widths=[70, 110],
)

pdf.h3("Login-Gated Pages")
pdf.table(
    ["Route", "Purpose"],
    [
        ["/onboarding", "Profile completion wizard (redirects if already done)"],
        ["/dashboard/seller", "Seller overview, listings, payments, credits, performance, notifications"],
        ["/dashboard/sell", "7-step listing creation wizard"],
        ["/dashboard/buyer", "Buyer overview, requests, saved listings, contacted listings, notifications"],
    ],
    col_widths=[55, 125],
)

pdf.h3("Admin Pages (role: 'admin' or 'moderator')")
pdf.table(
    ["Route", "Purpose"],
    [
        ["/admin", "Overview dashboard"],
        ["/admin/users", "User management"],
        ["/admin/listings", "Listing management"],
        ["/admin/moderation", "Moderation queue"],
        ["/admin/payments", "Payment monitoring"],
        ["/admin/pricing", "Pricing configuration"],
        ["/admin/audit", "Audit log viewer"],
    ],
    col_widths=[55, 125],
)

# 5. Components
pdf.add_page()
pdf.h1("5. Components")
pdf.body("17 React components in src/components/, all styled with CSS Modules:")
pdf.table(
    ["Component", "Purpose"],
    [
        ["onboarding-form.tsx", "Multi-step profile completion form"],
        ["image-uploader.tsx", "Drag-and-drop image upload with preview"],
        ["buyer-request-form.tsx", "Create/edit buyer request form"],
        ["listing-form.tsx", "7-step listing creation wizard"],
        ["listing-card.tsx", "Listing card for grid display"],
        ["listing-filters.tsx", "Search/filter sidebar"],
        ["listing-grid.tsx", "Responsive listing grid"],
        ["listing-status-badge.tsx", "Status badge with color coding"],
        ["payment-prompt.tsx", "M-Pesa STK Push modal with polling"],
        ["search-bar.tsx", "Search input with suggestions"],
        ["category-nav.tsx", "Category navigation menu"],
        ["header.tsx", "Site header with auth-aware nav"],
        ["footer.tsx", "Site footer"],
        ["info-page.tsx", "Shared layout for info pages"],
        ["service-worker-register.tsx", "Registers SW in production only"],
        ["pagination.tsx", "Page navigation"],
        ["empty-state.tsx", "Empty state placeholder"],
    ],
    col_widths=[60, 120],
)

# 6. Services
pdf.add_page()
pdf.h1("6. Services (Business Logic)")
pdf.body("14 server-side service modules in src/services/. All use the Supabase service-role client and contain the core business logic of the application.")
pdf.table(
    ["Service", "Responsibility"],
    [
        ["listing.service.ts (218 L)", "CRUD, status transitions, search, image management for listings"],
        ["payment.service.ts (207 L)", "Initiate/callback/reconcile M-Pesa payments, credit allocation"],
        ["search.service.ts (153 L)", "Listing search with filters, sorting, pagination"],
        ["buyer-request.service.ts", "Buyer request CRUD + status changes (pause/fulfill/renew)"],
        ["favorite.service.ts", "Add/remove/list user favorites (saved listings)"],
        ["notification.service.ts", "List/mark-read/delete in-app notifications"],
        ["contact-event.service.ts", "Record contact events (phone reveals) for audit & analytics"],
        ["listing-view.service.ts", "Record listing views with hourly deduplication"],
        ["profile.service.ts", "Profile CRUD, onboarding completion"],
        ["business-profile.service.ts", "Business profile management (KYC)"],
        ["category.service.ts", "Category and attribute retrieval"],
        ["admin.service.ts", "Admin operations: moderation, user management, audit"],
        ["pricing.service.ts", "Pricing config retrieval"],
        ["credit.service.ts", "Listing credit balance & transaction ledger"],
    ],
    col_widths=[60, 120],
)

# 7. Lib
pdf.add_page()
pdf.h1("7. Library Utilities")
pdf.body("10 utility files in src/lib/ providing cross-cutting infrastructure:")
pdf.table(
    ["File", "Purpose"],
    [
        ["env.ts", "Typed environment variable access with validation; never exposes server vars to browser"],
        ["daraja-client.ts", "Safaricom M-Pesa Daraja API client: OAuth token caching, STK Push, callback query"],
        ["monitoring.ts", "Sentry/monitoring helpers (DSN configured but not yet active)"],
        ["routes.ts", "Route path constants for type-safe navigation"],
        ["axios-client.ts", "Axios instance with interceptors"],
        ["query-client.ts", "TanStack Query client configuration"],
        ["listing-state-machine.ts", "Valid state transitions: draft -> awaiting_payment -> pending_review -> active -> sold/expired/suspended"],
        ["supabase/server.ts", "Server-side Supabase client (service role, bypasses RLS)"],
        ["supabase/client.ts", "Browser-side Supabase client (anon key, RLS-enforced)"],
        ["supabase/middleware.ts", "Clerk-Supabase session refresh middleware"],
    ],
    col_widths=[55, 125],
)

# 8. Database
pdf.add_page()
pdf.h1("8. Database Schema")
pdf.body("PostgreSQL database managed by Supabase. 69 migration files in supabase/migrations/ define the schema, RLS policies, indexes, PL/pgSQL functions, and seed data.")

pdf.h3("Extensions")
pdf.bullet("postgis - geographic radius search (ST_DWithin on geography(Point, 4326))")
pdf.bullet("pg_trgm - trigram fuzzy search on listing titles")
pdf.bullet("pgcrypto - UUID generation for primary keys")

pdf.h3("Key Tables (35+)")
pdf.table(
    ["Table", "Purpose"],
    [
        ["geographical_entity", "7-level Kenya admin hierarchy (country > region > county > constituency > sub_county > ward > locality) with PostGIS geo_point"],
        ["profile", "User profiles linked to Clerk user id; account_type + geo_entity_id + notification_preferences"],
        ["user_capability", "User roles: seller, buyer, agent"],
        ["business_profile", "Business verification data (KYC)"],
        ["category", "Categories + subcategories (7 main, seeded)"],
        ["category_attribute", "Custom attributes per category (text/number/select/boolean)"],
        ["category_relationship", "Directional/bidirectional category graph (e.g., pigs -> feed, vet)"],
        ["listing", "Core listing table with FTS search_vector + geo_point + geo_entity_id"],
        ["listing_image", "Listing images (storage URLs)"],
        ["listing_status_history", "Append-only status change log"],
        ["payment", "M-Pesa payment records with pricing_snapshot, idempotency_key, fulfilment_status"],
        ["callback_event", "Daraja callback audit/replay store"],
        ["listing_credit", "Credit balance per seller"],
        ["credit_transaction", "Credit ledger (append-only)"],
        ["pricing_config", "Configurable pricing (seeded)"],
        ["audit_log", "Immutable audit trail (no UPDATE/DELETE)"],
        ["buyer_request", "Buyer wanted listings"],
        ["favorite", "User favorites (saved listings)"],
        ["contact_event", "Phone reveal events with hashed visitor_key"],
        ["listing_view", "View tracking (hourly dedup)"],
        ["notification", "In-app notifications (typed enum + registry)"],
        ["behavioural_event", "Buyer behaviour tracking (8-type enum, decay-weighted)"],
        ["saved_search", "Buyer saved searches with alert_frequency + criteria_hash dedup"],
        ["saved_search_match", "Matched listings for saved searches (dedup via unique constraint)"],
        ["saved_search_match_queue", "Durable DB-queue for Direction B matching"],
        ["recommendation", "Generated recommendations with relevance_score + explanation"],
        ["recommendation_feedback", "Buyer feedback (dismissed/not_relevant/useful)"],
        ["recommendation_weight", "Admin-tunable scoring weights (6 signals, sum-to-100)"],
        ["nl_search_interpretation", "NL search parse logs (rule-based, no LLM)"],
        ["ui_backend_alignment", "UI/backend alignment audit results"],
        ["integration_audit_result", "E2E integration audit results"],
        ["report", "Listing reports (abuse/inappropriate)"],
        ["support_ticket", "User support tickets"],
    ],
    col_widths=[55, 125],
)

pdf.h3("Storage Buckets")
pdf.bullet("listing-images (public) - listing photos")
pdf.bullet("profile-images (public) - user avatars")
pdf.bullet("business-assets (private) - business documents")
pdf.bullet("verification-documents (private) - KYC documents")

pdf.h3("Key Database Functions")
pdf.bullet("set_updated_at() - trigger function for updated_at columns")
pdf.bullet("current_profile_id() - resolves Clerk user id to profile id (used in RLS policies)")

pdf.h3("Indexes")
pdf.bullet("GIN index on listing.search_vector (full-text search)")
pdf.bullet("GIN trigram index on listing.title (fuzzy search via pg_trgm)")
pdf.bullet("B-tree indexes on foreign keys and commonly filtered columns")

pdf.h3("Seeded Data")
pdf.bullet("47 Kenyan counties")
pdf.bullet("7 main categories with subcategories: Cattle, Maize, Poultry, Vegetables, Fruits, Grains, Dairy")
pdf.bullet("Category attributes (e.g., Cattle: breed, age, weight; Maize: variety, moisture_content)")
pdf.bullet("Pricing: listing_fee_standard=100 KES, featured_upgrade=200 KES, renewal=100 KES")
pdf.bullet("Demo data: 6 sellers, 20 listings with images")

# 9. API Routes
pdf.add_page()
pdf.h1("9. API Routes")
pdf.body("30 route handlers under src/app/api/ exposing the application's REST interface.")

pdf.h3("Listings")
pdf.table(
    ["Method / Route", "Purpose"],
    [
        ["POST /api/listings", "Create draft listing"],
        ["GET /api/listings/[id]", "Get listing by ID"],
        ["PATCH /api/listings/[id]", "Update listing"],
        ["DELETE /api/listings/[id]", "Delete listing"],
        ["POST .../mark-sold | pause | reactivate | renew", "Status transitions"],
        ["POST .../confirm-availability", "Confirm still available"],
        ["GET/POST/PUT/DELETE .../images", "Image upload lifecycle (signed URLs, confirm, reorder, delete)"],
        ["POST .../contact", "Record contact event (phone reveal)"],
        ["POST .../view", "Record view (hourly dedup)"],
    ],
    col_widths=[80, 100],
)

pdf.h3("Payments")
pdf.table(
    ["Method / Route", "Purpose"],
    [
        ["POST /api/payments/initiate", "Initiate M-Pesa STK Push"],
        ["POST /api/payments/callback", "Daraja callback (always returns 200)"],
        ["GET /api/payments/[id]", "Payment status lookup (polled by frontend)"],
    ],
    col_widths=[80, 100],
)

pdf.h3("Search, Favorites, Buyer Requests, Notifications")
pdf.table(
    ["Method / Route", "Purpose"],
    [
        ["GET /api/search", "Search listings with filters"],
        ["GET/POST/DELETE /api/favorites", "User favorites (saved listings)"],
        ["GET/POST/PATCH/DELETE /api/buyer-requests", "Buyer request CRUD + pause/fulfill/renew"],
        ["GET/POST/PATCH/DELETE /api/notifications", "Notifications list, mark-read, delete"],
    ],
    col_widths=[80, 100],
)

pdf.h3("Admin")
pdf.table(
    ["Method / Route", "Purpose"],
    [
        ["GET /api/admin/moderation/queue", "Moderation queue (admin/moderator only)"],
        ["POST /api/admin/moderation/[listingId]/decision", "Approve/reject/request corrections/suspend"],
    ],
    col_widths=[80, 100],
)

pdf.h3("Cron, Webhooks, Profile")
pdf.table(
    ["Method / Route", "Purpose"],
    [
        ["POST /api/cron/listing-expiry", "Expire listings past expires_at (daily 3 AM)"],
        ["POST /api/cron/reconcile-payments", "Reconcile pending payments with Daraja (daily 4 AM)"],
        ["POST /api/webhooks/clerk", "Clerk user.created/updated -> upsert profile"],
        ["POST /api/profile/onboarding", "Complete onboarding"],
    ],
    col_widths=[80, 100],
)

# 10. Cron
pdf.add_page()
pdf.h1("10. Cron Jobs & Scheduled Functions")
pdf.body("Two cron jobs defined in vercel.json, both running once daily (Vercel Hobby plan limit: max 2 crons, each at most once-daily):")
pdf.table(
    ["Schedule", "Endpoint", "Purpose"],
    [
        ["0 3 * * * (daily 3 AM)", "/api/cron/listing-expiry", "Marks listings as expired when expires_at < now() and status is active"],
        ["0 4 * * * (daily 4 AM)", "/api/cron/reconcile-payments", "Queries Daraja STK Push status for payments pending >5 min; updates to successful/failed"],
    ],
    col_widths=[45, 50, 85],
)
pdf.body("Both cron endpoints authenticate via a CRON_SECRET bearer token. The schedule was reduced from hourly to daily to fit Vercel Hobby plan limits.")

# 11. Auth
pdf.add_page()
pdf.h1("11. Authentication Model")
pdf.h3("Provider: Clerk v7")
pdf.body("Clerk handles all authentication, session management, and provides the sign-in/sign-up UI. It integrates natively with Supabase via a shared middleware.")
pdf.h3("Middleware (src/middleware.ts)")
pdf.body("clerkMiddleware protects /dashboard, /admin, and /onboarding routes. The Supabase session refresh runs in parallel to keep the database session in sync with the Clerk session.")
pdf.h3("Public-Browsing-First")
pdf.body("Marketplace, listings, seller profiles, and buyer requests are publicly accessible without login. This is a deliberate product-design decision: a website where one does not have to log in at first.")
pdf.h3("Phone Number Gating")
pdf.body("Contact phone numbers are only revealed to logged-in users. The phone is fetched server-side only when auth() confirms a logged-in user, and the reveal is recorded as a contact_event for audit. Anonymous users see a lock icon and a sign-in prompt.")
pdf.h3("Admin Roles")
pdf.body("Admin and moderator roles are stored in Clerk publicMetadata.role and verified server-side in the admin layout and API routes. The role check uses Clerk's publicMetadata (role='admin' shows admin button instead of normal dashboard).")
pdf.h3("Profile Sync")
pdf.body("A Clerk webhook (/api/webhooks/clerk) creates or updates a Supabase profile row on user.created and user.updated events. The webhook is verified with Svix signature validation using CLERK_WEBHOOK_SECRET.")
pdf.h3("RLS Integration")
pdf.body("The current_profile_id() SQL function resolves the Clerk user ID to a Supabase profile ID, which is used in all row-level security policies to scope data to the authenticated user.")

# 12. Payment pipeline
pdf.add_page()
pdf.h1("12. Payment Pipeline (Daraja M-Pesa STK Push)")
pdf.body("Payments flow through Safaricom's Daraja M-Pesa STK Push API. The pipeline is designed for idempotency and callback resilience.")
pdf.h3("End-to-End Flow")
pdf.code(
    "User clicks 'Pay'\n"
    "       |\n"
    "       v\n"
    "POST /api/payments/initiate\n"
    "   1. Validate input (Zod)\n"
    "   2. Check for existing pending/successful payment (idempotency)\n"
    "   3. Create payment row -> status='initiated'\n"
    "   4. Call daraja-client.stkPush()\n"
    "   5. Update -> status='pending', provider_checkout_id set\n"
    "       |\n"
    "       v\n"
    "Frontend polls GET /api/payments/[id] every 3s\n"
    "       |\n"
    "       v  (user approves on phone)\n"
    "Daraja sends callback\n"
    "       |\n"
    "       v\n"
    "POST /api/payments/callback\n"
    "   1. Parse & validate callback (Zod)\n"
    "   2. Find payment by checkout_request_id\n"
    "   3. On success:\n"
    "      - Update -> status='successful', receipt set\n"
    "        (conditional on provider_receipt_number IS NULL -> idempotency)\n"
    "      - Call fulfilPayment():\n"
    "        * listing_fee      -> listing status -> 'pending_review'\n"
    "        * featured_upgrade -> listing.is_featured = true\n"
    "        * credit_purchase  -> add credits\n"
    "        * renewal          -> extend expires_at\n"
    "   4. Always return HTTP 200 (Daraja requirement)\n"
    "       |\n"
    "       v\n"
    "Frontend detects status='successful' -> redirect"
)
pdf.h3("Reconciliation (fallback)")
pdf.body("If a callback is missed, the daily 4 AM cron queries Daraja's queryStkPush() API for payments pending >5 minutes and processes the result or marks them failed. This ensures no payment is left hanging indefinitely.")
pdf.h3("Idempotency")
pdf.body("Idempotency is enforced via a unique constraint on provider_receipt_number. The callback only updates a payment if the receipt number is NULL, preventing duplicate fulfilment if Daraja retries the callback.")
pdf.h3("Daraja Client (src/lib/daraja-client.ts)")
for b in [
    "Caches OAuth access token (1-hour expiry).",
    "Formats phone numbers to 254XXX format.",
    "Generates password as Base64(shortcode + passkey + timestamp).",
    "Supports sandbox and production environments via DARAJA_ENVIRONMENT.",
]:
    pdf.bullet(b)

# 13. Search
pdf.add_page()
pdf.h1("13. Search Pipeline")
pdf.h3("Database Layer")
pdf.body("The listing table has a search_vector tsvector column generated from title (weight A) and description (weight B):")
pdf.code(
    "search_vector = setweight(to_tsvector('english', title), 'A') ||\n"
    "                setweight(to_tsvector('english', description), 'B')"
)
pdf.bullet("GIN index on search_vector for fast full-text search.")
pdf.bullet("GIN trigram index on title (via pg_trgm) for fuzzy matching.")
pdf.h3("Application Layer (src/services/search.service.ts)")
pdf.body("The searchListings() service currently uses Supabase client with ilike pattern matching:")
pdf.code(".or(`title.ilike.%${query}%,description.ilike.%${query}%`)")
pdf.h3("Filters & Sorting")
for b in [
    "Filters: category, county, price_min, price_max, condition, sort.",
    "Sort options: recent, price_low, price_high, relevant.",
    "Visibility: only listings where status='active' AND moderation_status='approved' AND expires_at > now().",
    "Pagination: limit/offset based.",
]:
    pdf.bullet(b)
pdf.body("Note: The FTS search_vector column and GIN indexes exist in the schema but the current service uses ilike. The FTS infrastructure is ready for future optimization to to_tsquery.")

# 14. Build & Deploy
pdf.add_page()
pdf.h1("14. Build & Deployment Pipeline")
pdf.h3("Build Commands")
pdf.bullet("Build: npx vite build (or next build)")
pdf.bullet("Test: npm test")
pdf.bullet("Single test: npm test -- -t TestName")
pdf.bullet("Type check: npx tsc --noEmit")
pdf.h3("Next.js Config (next.config.ts)")
pdf.bullet("Bundle analyzer enabled via @next/bundle-analyzer when ANALYZE=true.")
pdf.bullet("Image optimization configured for external Supabase storage URLs.")
pdf.bullet("Custom headers for manifest.json (Content-Type: application/manifest+json) and sw.js (Content-Type: application/javascript, Cache-Control: no-cache).")
pdf.h3("Deployment")
pdf.bullet("Platform: Vercel (Hobby plan).")
pdf.bullet("Cron: 2 once-daily jobs (listing-expiry at 3 AM, reconcile-payments at 4 AM).")
pdf.bullet("All secrets via Vercel environment variables (SCREAMING_SNAKE_CASE).")
pdf.bullet("Database: Supabase managed PostgreSQL; migrations applied via supabase CLI.")
pdf.h3("TypeScript Config")
pdf.bullet("Strict mode enabled.")
pdf.bullet("noUncheckedIndexedAccess: true.")
pdf.bullet("Path alias: @/* -> ./src/*")

# 15. PWA
pdf.add_page()
pdf.h1("15. PWA Configuration")
pdf.h3("Manifest (public/manifest.json)")
for b in [
    "Name: Agrilink Kenya. Display: standalone. Orientation: portrait-primary.",
    "Theme color: #174C3C (dark green). Background: #FFFFFF.",
    "Icons: 192x192, 512x512, maskable icon. Start URL: /.",
]:
    pdf.bullet(b)
pdf.h3("Service Worker (public/sw.js)")
for b in [
    "Static cache: version v1, caches app shell on install.",
    "Runtime cache: caches GET requests at runtime.",
    "App-shell precaching: core pages precached for offline access.",
    "Private path exclusion: /dashboard, /admin, and /api routes are never cached.",
    "Offline fallback: navigation requests fall back to /offline when network fails.",
    "Cache strategy: cache-first for static assets, network-first for navigation.",
]:
    pdf.bullet(b)
pdf.h3("Registration")
pdf.body("The ServiceWorkerRegister component registers the SW only in production builds (disabled in dev).")

# 16. Env vars
pdf.add_page()
pdf.h1("16. Environment Variables")
pdf.body("All variables are accessed through src/lib/env.ts which provides typed access and validation. Server-only variables are never exposed to the browser bundle. Names only - no values.")
pdf.table(
    ["Variable", "Scope", "Purpose"],
    [
        ["NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "Browser", "Clerk publishable key"],
        ["CLERK_SECRET_KEY", "Server", "Clerk secret key"],
        ["CLERK_WEBHOOK_SECRET", "Server", "Svix webhook verification secret"],
        ["NEXT_PUBLIC_SUPABASE_URL", "Browser", "Supabase project URL"],
        ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "Browser", "Supabase anon key (RLS-enforced)"],
        ["SUPABASE_SERVICE_ROLE_KEY", "Server", "Supabase service role key (bypasses RLS)"],
        ["NEXT_PUBLIC_APP_URL", "Browser", "App base URL"],
        ["DARAJA_CONSUMER_KEY", "Server", "Daraja OAuth consumer key"],
        ["DARAJA_CONSUMER_SECRET", "Server", "Daraja OAuth consumer secret"],
        ["DARAJA_SHORTCODE", "Server", "Paybill/till number (174379 in sandbox)"],
        ["DARAJA_PASSKEY", "Server", "STK Push passkey"],
        ["DARAJA_ENVIRONMENT", "Server", "'sandbox' or 'production'"],
        ["DARAJA_CALLBACK_URL", "Server", "Public URL for Daraja callbacks"],
        ["CRON_SECRET", "Server", "Bearer token for cron job authentication"],
        ["NEXT_PUBLIC_SENTRY_DSN", "Browser", "Sentry DSN (optional, currently unused)"],
    ],
    col_widths=[70, 25, 85],
)

# 17. End-to-end lifecycle
pdf.add_page()
pdf.h1("17. End-to-End Request Lifecycle")
pdf.h3("Public Browse")
pdf.body("Anonymous user visits /marketplace -> Next.js Server Component calls search.service.searchListings() with the Supabase service-role client -> PostgreSQL query (status=active, moderation_status=approved, expires_at > now()) -> results rendered as Server Component HTML -> client-side TanStack Query hydrates for subsequent filter changes.")
pdf.h3("Listing Detail & Phone Reveal")
pdf.body("Anonymous user visits /listings/[slug] -> server fetches listing (public) -> SellerContact component renders lock + sign-in prompt (phone NOT sent to browser). Logged-in user -> server fetches phone via auth() check -> renders phone + call/WhatsApp buttons -> POST /api/listings/[id]/contact records a contact_event.")
pdf.h3("Create Listing & Pay")
pdf.body("Logged-in seller visits /dashboard/sell -> 7-step wizard (React Hook Form + Zod) -> POST /api/listings creates draft (status=draft) -> image upload via signed URLs to listing-images bucket -> POST /api/payments/initiate triggers Daraja STK Push -> frontend polls /api/payments/[id] -> Daraja callback POST /api/payments/callback fulfilts payment and sets listing status=pending_review -> admin approves in /admin/moderation -> listing status=active.")
pdf.h3("Admin Moderation")
pdf.body("Admin (role='admin' in Clerk publicMetadata) visits /admin/moderation -> server verifies role -> admin.service.getModerationQueue() returns pending_review listings -> admin decision POST /api/admin/moderation/[listingId]/decision -> listing status -> active (approved) or suspended (rejected) -> audit_log entry written.")
pdf.h3("Cron: Listing Expiry")
pdf.body("Daily 3 AM: Vercel cron calls POST /api/cron/listing-expiry with CRON_SECRET bearer -> service updates all listings where expires_at < now() AND status=active to status=expired -> listing_status_history rows appended.")

# 18. Security
pdf.add_page()
pdf.h1("18. Security & Row-Level Security")
pdf.h3("Row-Level Security (RLS)")
pdf.bullet("RLS enabled on all profile, listing, payment, buyer_request, favorite, and notification tables.")
pdf.bullet("Policies use current_profile_id() to scope data to the authenticated user.")
pdf.bullet("Service role key bypasses RLS for server-side operations (services, cron, webhooks).")
pdf.bullet("Browser client uses anon key with RLS enforcement.")
pdf.h3("Audit Trail")
pdf.bullet("audit_log table is immutable - no UPDATE or DELETE permissions granted.")
pdf.bullet("listing_status_history is append-only, recording every status transition.")
pdf.bullet("credit_transaction is an append-only ledger.")
pdf.bullet("contact_event records every phone reveal for audit.")
pdf.h3("Webhook Verification")
pdf.bullet("Clerk webhook verified with Svix signature using CLERK_WEBHOOK_SECRET.")
pdf.bullet("Cron endpoints authenticated via CRON_SECRET bearer token.")
pdf.h3("Payment Security")
pdf.bullet("Idempotency via unique constraint on provider_receipt_number.")
pdf.bullet("Daraja callback always returns HTTP 200 (prevents retries flooding the system).")
pdf.bullet("Reconciliation cron catches missed callbacks within 5 minutes.")
pdf.h3("Environment Variable Safety")
pdf.bullet("All env vars accessed through src/lib/env.ts with typed access and validation.")
pdf.bullet("Server-only vars (CLERK_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY, DARAJA_*) never prefixed with NEXT_PUBLIC_.")

# 19. Design system
pdf.add_page()
pdf.h1("19. Design System")
pdf.body("Agrilink Kenya uses a premium agricultural brand identity with a deliberate visual language. The design system avoids flooding the UI with green - it uses ivory/white backgrounds with green as an accent.")
pdf.h3("Typography")
pdf.bullet("DM Sans - headings and UI elements")
pdf.bullet("Inter - body text and interface")
pdf.bullet("Newsreader - long-form / editorial content")
pdf.h3("Color Palette")
pdf.bullet("Primary: #174C3C (dark green) - theme color, brand accent")
pdf.bullet("Backgrounds: ivory/white - avoids overwhelming green")
pdf.bullet("Neutral tones for text and borders")
pdf.h3("Styling Approach")
pdf.bullet("CSS Modules for scoped, component-level styles.")
pdf.bullet("Design tokens defined in src/styles/tokens.css.")
pdf.bullet("No Tailwind - per architectural constraint.")
pdf.bullet("7-phase visual redesign fully implemented across all pages.")

# 20. Discovery Intelligence Workstream
pdf.add_page()
pdf.h1("20. Discovery Intelligence Workstream")
pdf.body(
    "A 10-phase discovery_intel capability workstream (121 tasks) was completed on 2026-12-14, "
    "adding advanced discovery and personalization capabilities on top of the remediated base. "
    "All 40 design findings resolved. 25 migrations (42-66) with real SQL, RLS, indexes, and PL/pgSQL RPCs."
)
pdf.h3("Capabilities Delivered")
for b in [
    "Phase 0: UI/Backend alignment audit infrastructure (table + service + admin UI + static analysis script).",
    "Phase 1: Category-specific dynamic attributes & forms (7 category types, admin CRUD, filter panel).",
    "Phase 2: Location & geo filtering with PostGIS radius search (geographical_entity 7-level hierarchy, 47 counties + 53 constituencies seeded).",
    "Phase 3: Advanced search + rule-based NL parsing (no LLM, no paid API; category/geo dictionaries, confidence scoring, ambiguity detection).",
    "Phase 4: Hybrid recommendation engine (6 weighted signals, admin-tunable, negative-feedback exclusion, truthful explanations).",
    "Phase 5: Category relationship graph (27 seeded agricultural relationships, bidirectional + directional).",
    "Phase 6: Behavioural event tracking (8-type enum, power-law decay RPC, explicit vs inferred weighting).",
    "Phase 7: Saved searches & continuous matching (Direction A immediate + Direction B durable queue, dedup, max 50 per buyer).",
    "Phase 8: Personalized discovery feed (multi-source: saved-search matches + category affinity + nearby + new-user fallback).",
    "Phase 9: Admin & analytics extensions (geo management page, saved-search + recommendation analytics routes).",
    "Phase 10: Final integration audit (E2E workflow skeletons, state consistency, actual data verification).",
]:
    pdf.bullet(b)

# 21. Remediation Status
pdf.add_page()
pdf.h1("21. Remediation Status (10-Phase Audit + R1-R4)")
pdf.h3("10-Phase Audit-and-Remediation (COMPLETE)")
pdf.body("48 findings resolved across 10 phases (111 tasks). All P0 and P1 findings resolved. Exit gate green: typecheck, lint (0 errors), build (114 routes), 199 unit tests, link integrity.")
pdf.table(
    ["Phase", "Name", "Status"],
    [
        ["0", "Baseline Audit", "Complete"],
        ["1", "Identity, RLS & Access Control", "Complete"],
        ["2", "PWA Privacy & Service Worker", "Complete"],
        ["3", "Listing Lifecycle & Wizard", "Complete"],
        ["4", "Image Upload Pipeline", "Complete"],
        ["5", "Payment Integrity (Daraja M-Pesa)", "Complete"],
        ["6", "Search & Discovery", "Complete"],
        ["7", "Buyer Features (requests, favorites)", "Complete"],
        ["8", "Admin & Moderation", "Complete"],
        ["9", "App Shells, Route Groups, UI", "Complete"],
        ["10", "Route Integrity, Observability, Tests", "Complete"],
    ],
    col_widths=[20, 100, 50],
)
pdf.h3("Post-Audit Remediation R1-R4 (COMPLETE 2026-12-15)")
pdf.table(
    ["#", "Task", "Status"],
    [
        ["R1", "Fix schema drift in saved-search matching RPCs (migration 68) - geographical_entity + geo_point + ST_DWithin", "Complete"],
        ["R2", "Wire DISCOVERY_FEED_FRESHNESS_DAYS env var into get_discovery_feed RPC (migration 69)", "Complete"],
        ["R3", "Fix audit trigger population - runUiAlignmentAudit + runIntegrationE2ESuite wired to routes", "Complete"],
        ["R4", "Replace 22 false-confidence expect(true).toBe(true) tests with honest it.skip stubs", "Complete"],
    ],
    col_widths=[15, 130, 25],
)
pdf.h3("Current Exit Gate (2026-12-15)")
for b in [
    "typecheck: passes (tsc --noEmit, strict mode)",
    "lint: 0 errors, 46 warnings (all pre-existing unused vars + skip-gated E2E skeletons)",
    "build: 114 routes, 64 static pages (Next.js 16.5.1 Turbopack)",
    "unit tests: 199 passed / 207 skipped (Vitest 3.x)",
    "link integrity: all 114 links valid",
    "migrations: 69 applied to remote Supabase (project agri_link); idempotent",
    "zero expect(true).toBe(true) in tests/",
    "zero legacy geo references (county/location_id/locality) in migration 68 SQL code",
]:
    pdf.bullet(b)
pdf.h3("Remaining Work (R5-R15)")
for b in [
    "R5: Service unit tests (mock Supabase, exercise all 7 discovery_intel service branches) - Large",
    "R6: Integration tests (real DB-seeded RPC calls) - Large",
    "R7-R11: E2E tests (buyer/seller/admin workflows, state consistency, actual data verification) - XL",
    "R12: Fix misleading test name in behavioural-events.test.ts - Small",
    "R13: Final exit gate with E2E - Small",
    "R14: Migrate middleware -> proxy (Next.js deprecation) - Small",
    "R15: Migrate Clerk createRouteMatcher -> resource-based auth - Medium",
]:
    pdf.bullet(b)

# Closing
pdf.add_page()
pdf.h1("Document End")
pdf.body("This document was generated automatically from the Agrilink Kenya codebase. It reflects the state of the repository at the time of generation. For the most current information, refer to the source code and AGENTS.md in the repository.")
pdf.ln(4)
pdf.body(f"Generated: {datetime.now().strftime('%B %d, %Y at %H:%M')}")
pdf.body("Repository: https://github.com/Kibe1993/Agri_Link")
pdf.body("Working directory: C:\\Users\\kiber\\Desktop\\Agrilink")

out = r"C:\Users\kiber\Desktop\Agrilink\Agrilink-Kenya-Documentation.pdf"
pdf.output(out)
print(f"PDF written to {out}")