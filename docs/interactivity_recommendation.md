# Agrilink Listing Interactivity System — Architecture Audit & Implementation Blueprint

> **Document:** `interactivity_recommendation.md`
> **Status:** Audit complete — blueprint ready for implementation planning
> **Date:** 2026-12-21
> **Author:** Architecture audit (spec-requirement-agent)
> **Companion spec:** `.codeartsdoer/specs/interactivity/spec.md`
> **Scope:** Listing comments, nested replies, like/dislike reactions, sharing, reporting, moderation, notifications — across Produce, Products, Services and Institutions.

---

## Table of Contents

1. [Executive Audit Findings](#1-executive-audit-findings)
2. [Existing Architecture Assessment](#2-existing-architecture-assessment)
3. [Existing Reusable Components and Services](#3-existing-reusable-components-and-services)
4. [Missing Functionality](#4-missing-functionality)
5. [Database Architecture](#5-database-architecture)
6. [Entity Relationship Explanation](#6-entity-relationship-explanation)
7. [Thread Hierarchy Design](#7-thread-hierarchy-design)
8. [Reaction Architecture](#8-reaction-architecture)
9. [API Architecture](#9-api-architecture)
10. [Service-Layer Architecture](#10-service-layer-architecture)
11. [Frontend Component Architecture](#11-frontend-component-architecture)
12. [Listing Integration Strategy](#12-listing-integration-strategy)
13. [Security Model](#13-security-model)
14. [RLS Policies and Authorisation Requirements](#14-rls-policies-and-authorisation-requirements)
15. [Storage Strategy](#15-storage-strategy)
16. [Indexing Strategy](#16-indexing-strategy)
17. [Pagination and Query Optimisation](#17-pagination-and-query-optimisation)
18. [Caching Strategy](#18-caching-strategy)
19. [Rate Limiting](#19-rate-limiting)
20. [Spam Prevention](#20-spam-prevention)
21. [Commercial-Advertisement Circumvention Prevention](#21-commercial-advertisement-circumvention-prevention)
22. [Moderation and Reporting](#22-moderation-and-reporting)
23. [Notifications](#23-notifications)
24. [Performance Considerations](#24-performance-considerations)
25. [Migration Strategy](#25-migration-strategy)
26. [Testing Strategy](#26-testing-strategy)
27. [Implementation Phases](#27-implementation-phases)
28. [Acceptance Criteria](#28-acceptance-criteria)
29. [Risks and Unresolved Decisions](#29-risks-and-unresolved-decisions)

---

## 1. Executive Audit Findings

The Agrilink codebase was inspected end-to-end across 184+ Supabase migrations, ~60 service modules, ~90 API routes, ~100 React components, and ~110 test files. The headline finding is unambiguous:

### 1.1 Verdict

**The listing interactivity system is effectively absent.** No database tables, no API routes, no services, and no frontend components exist for comments, threaded replies, like/dislike reactions on listings or comments, or listing sharing. The only interaction-adjacent features present are:

- **Favorites** (`favorite` table + `favorite.service.ts` + `FavoriteButton`) — a bookmark, not a discussion.
- **Listing reports** (`report` table + `/api/listings/[id]/report` + `ReportListingModal`) — listing-only, no comment reports.
- **Seller contact** (`seller-contact.tsx` with WhatsApp `wa.me` deep link) — direct contact, not public discussion.
- **Behavioural events** (`behavioural_event` table) — buyer-side tracking, no interaction events.

### 1.2 Key Positive Findings (Reusable Foundation)

The existing architecture is mature and provides a strong, secure foundation to build on:

1. **RLS is universal and consistent.** Every table has RLS; the `current_profile_id()` and `is_admin()` helpers (migration 15) resolve identity from the Clerk JWT via `auth.jwt() ->> 'sub'`. This is the canonical pattern all new tables must follow.
2. **Ownership verification is server-side.** `listing.service.ts` fetches the row and compares `seller_profile_id !== session.profile.id` before any mutation — it does **not** trust the client. This pattern must be replicated for comment ownership.
3. **Rate limiting is wired.** `rate-limit-middleware.ts` exposes `enforceRateLimit()` and a `RATE_LIMIT_CONFIGS` registry. New endpoints add a config entry — no new infrastructure.
4. **Notifications are generic.** `notification.service.ts` exposes `createNotification({ profileId, title, message, type, relatedEntityId })` backed by a polymorphic `notification` table. It is reusable as-is for interaction notifications.
5. **Audit logging is immutable.** `audit.service.ts` exposes `writeAuditLog()` backed by an append-only `audit_log` table. Reusable for moderation actions.
6. **Moderation service is parameterised.** `moderation.service.ts` already handles listing, service-offering and institutional-offering moderation queues with `requirePermission(session, "moderation:decide")`. The pattern extends to comments.
7. **Role-based permissions exist.** `permissions.ts` defines `moderator` and `super_admin` roles with `moderation:decide`, `admin:reports:read`, `admin:reports:update`. Comment moderation slots into this.
8. **Proven interaction-table pattern.** `favorite` (`profile_id` + `listing_id` unique constraint, upsert) and `saved_seller` (self-save check constraint) are exact templates for reaction tables.
9. **Closest comment analog.** `service_enquiry` and `institutional_enquiry` tables store a `message` + `status` + `provider_response` against an offering — the nearest existing pattern to a comment, though they are 1:1 enquiry/response, not threaded.
10. **Listing lifecycle is well-defined.** `listing-state-machine.ts` enumerates valid transitions; `deleted_at` provides soft delete; `moderation_status` gates visibility. Interactions must respect all three.

### 1.3 Key Gaps

| Gap | Impact |
|---|---|
| Zero comment/reply tables | No discussion possible |
| Zero reaction tables | No like/dislike possible |
| Zero share mechanism | No `navigator.share`, no clipboard copy, no share analytics |
| `report` table is listing-only (FK `listing_id`) | Cannot report comments without a new table or polymorphic redesign |
| `behavioural_event_type_enum` lacks interaction events | Like/dislike/comment events cannot be tracked without enum extension |
| `NotificationType` union lacks interaction types | Type-safe notification creation would break; needs extension |
| No frontend interaction components | Listing detail page has no comment section, no reaction row, no share button |
| No interaction tests | No regression protection for the new system |

### 1.4 Critical Business-Model Risk

Agrilink uses a **paid listing-credit publication model** (`authorise_publication` RPC, `bracket_token_rate`, `credit_package`). The interaction system must not become a free publication channel. The existing `listing` table is the only entity that flows through search, discovery, and recommendation — comments must never enter those pipelines. This is an architectural invariant, not just a UI concern.

---

## 2. Existing Architecture Assessment

### 2.1 Stack (confirmed)

- **Next.js 16 App Router** — Server Components by default; `"use client"` for interactivity.
- **TypeScript strict** — `noUncheckedIndexedAccess: true`, no `any`.
- **Supabase PostgreSQL** — single DB, RLS on every table.
- **Clerk v7** — identity via JWT; `getSession()` returns `{ clerkUserId, profile, role }`.
- **TanStack Query** — client state via `getQueryClient()`.
- **Zod** — validation at every input boundary.
- **CSS Modules** — no Tailwind; tokens in `src/styles/tokens.css`.

### 2.2 Four-Layer Separation (confirmed)

```
UI (components/) → Service (services/) → Data Access (lib/supabase/) → Validation (schemas/)
```

Business logic never lives in UI components. Services own orchestration. Data access is via three Supabase clients:
- `getSupabaseAuthenticated()` — RLS-enforced, user-scoped.
- `getSupabaseServiceRole()` — bypasses RLS; **must** re-impose authorisation in service code.
- `getSupabasePublic()` — anon, read-only public data.

### 2.3 Listing Visibility Contract (confirmed)

A listing is publicly visible iff:
```
status = 'active'
AND moderation_status = 'approved'
AND (expires_at IS NULL OR expires_at > now())
AND deleted_at IS NULL
```

This is enforced in RLS (`public read active listings` policy, migration 7 + 154 + 176) and in every search/recommendation RPC (migrations 180–184). **Interaction visibility must derive from this same predicate** — a comment is publicly readable only if its parent listing is publicly visible.

### 2.4 Existing Interaction-Adjacent Tables

| Table | Purpose | Reuse for interactivity? |
|---|---|---|
| `favorite` | Listing bookmark (profile + listing, unique) | **Pattern template** for reactions |
| `saved_seller` | Seller bookmark (self-save blocked) | **Pattern template** (check constraint) |
| `contact_event` | Seller-contact audit (server-insert) | Pattern for share analytics |
| `listing_view` | View audit (server-insert, dedup) | Pattern for share analytics |
| `report` | Listing reports (FK listing_id) | **Extend** — needs comment reports |
| `notification` | Generic in-app + email notifications | **Reuse as-is** |
| `behavioural_event` | Buyer behaviour tracking | **Extend enum** |
| `audit_log` | Immutable admin action log | **Reuse as-is** |
| `support_ticket` | User support tickets | Pattern reference |
| `service_enquiry` | 1:1 service enquiry + response | **Pattern reference** for comments |
| `institutional_enquiry` | 1:1 institutional enquiry | Pattern reference |
| `recommendation_feedback` | Rec feedback (dismissed/useful) | Pattern reference for reactions |

### 2.5 Existing API Route Conventions

Routes follow `/api/{resource}/{id}/{sub-resource}/route.ts`. Examples:
- `/api/listings/[id]/report/route.ts`
- `/api/listings/[id]/publish/route.ts`
- `/api/listings/[id]/contact/route.ts`
- `/api/favorites/[listingId]/route.ts`
- `/api/notifications/route.ts`

All routes: (1) call `getSession()`, (2) enforce rate limit, (3) parse body with Zod, (4) delegate to a service, (5) map errors to HTTP status. The interaction API must follow this exact shape.

---

## 3. Existing Reusable Components and Services

### 3.1 Backend — Reusable as-is

| Asset | Location | Reuse |
|---|---|---|
| `getSession()` | `src/services/auth.service.ts` | Identity for all interaction endpoints |
| `createNotification()` | `src/services/notification.service.ts` | Comment/reply/reaction notifications |
| `writeAuditLog()` | `src/services/audit.service.ts` | Moderation action audit |
| `enforceRateLimit()` | `src/lib/rate-limit-middleware.ts` | All interaction endpoints |
| `requirePermission()` | `src/lib/permissions.ts` | Moderator actions |
| `getSupabaseAuthenticated/ServiceRole/Public()` | `src/lib/supabase/` | Data access |
| `recordEvent()` | `src/services/behavioural.service.ts` | Like/dislike behavioural signals |
| `NotFoundError`, `AuthorizationError` | `src/types/auth.types` | Error handling |

### 3.2 Backend — Pattern to replicate

| Asset | Pattern to copy |
|---|---|
| `favorite.service.ts` | Upsert with unique constraint, ownership via `session.profile.id`, behavioural event fire-and-forget |
| `listing.service.ts` (`updateListing`, `deleteListing`) | Fetch → compare owner → mutate; soft-delete via `deleted_at` |
| `moderation.service.ts` (`decide`) | `requirePermission` → fetch → transition → audit → notify |
| `/api/listings/[id]/report/route.ts` | Session → rate limit → Zod → ownership check (can't report own) → insert with 23505 duplicate handling |

### 3.3 Frontend — Reusable as-is

| Asset | Location | Reuse |
|---|---|---|
| `FavoriteButton` | `src/components/favorite-button.tsx` | Pattern for `ReactionButton` |
| `ReportListingModal` | `src/components/report-listing-modal.tsx` | Pattern for `ReportCommentModal` |
| `SellerContact` (WhatsApp `wa.me`) | `src/components/seller-contact.tsx` | Pattern for WhatsApp share |
| `Modal`, `Toast`, `EmptyState`, `StatusBadge` | `src/components/ui/` | Interaction UI primitives |
| `ProfileSummary` | `src/components/ui/profile-summary.tsx` | Comment author display |
| CSS Modules + tokens | `src/styles/tokens.css` | Styling |

### 3.4 Frontend — Pattern to replicate

`FavoriteButton` is the canonical client interaction component: optimistic state, fetch to API, error rollback, loading state. The `ReactionButton` and `ShareButton` follow the same shape.

---

## 4. Missing Functionality

### 4.1 Completely missing (must build)

1. **`listing_comment` table** — comments attached to a listing, with parent-comment self-reference for threading, soft delete, edit tracking, content hash for spam detection.
2. **`listing_reaction` table** — like/dislike on a listing (unique per actor per listing).
3. **`comment_reaction` table** — like/dislike on a comment (unique per actor per comment).
4. **`comment_report` table** — reports against comments (distinct from listing `report`).
5. **`comment_moderation_action` table** — moderator actions on comments (hide/remove/warn) with audit.
6. **`share_event` table** — share analytics (button click, native share, copy link).
7. **Comment service** — create, reply, edit, delete, retrieve tree, paginate.
8. **Reaction service** — set/switch/remove, aggregate counts.
9. **Share service** — record share events, generate canonical URL.
10. **Comment moderation service** — queue, decide, audit.
11. **Comment content filter** — server-side spam/circumvention detection.
12. **API routes** — ~12 new routes (see §9).
13. **Frontend components** — `CommentSection`, `CommentItem`, `CommentComposer`, `ReactionRow`, `ShareButton`, `ReportCommentModal`, `CommentModerationQueue`.
14. **Integration** — mount `CommentSection` + `ReactionRow` + `ShareButton` on every listing detail page (Produce, Products, Services, Institutions).
15. **Tests** — DB, RLS, API, service, component, e2e (see §26).

### 4.2 Partially present (must extend)

1. **`report_reason_enum`** — add comment-specific reasons (`unrelated_advertisement`, `fraudulent_promotion`, `harassment`, `misleading_information`).
2. **`behavioural_event_type_enum`** — add `listing_liked`, `listing_disliked`, `comment_posted`, `comment_liked`.
3. **`NotificationType`** — add `comment_received`, `reply_received`, `comment_moderation`.
4. **`RATE_LIMIT_CONFIGS`** — add `COMMENT_CREATE`, `REACTION_TOGGLE`, `SHARE_EVENT`, `COMMENT_REPORT`.
5. **`Permission`** — add `moderation:comment:decide`, `moderation:comment:read`.

### 4.3 Existing functionality that should be improved

1. **`report` table** is listing-only. Rather than polymorphising it (risky for existing data), create a separate `comment_report` table with the same shape. Keep listing reports untouched.
2. **`behavioural_event`** only tracks buyer-side events. Interaction events are actor-side; reuse the table but document that `buyer_profile_id` semantically becomes `actor_profile_id` for interaction events (or add a nullable `actor_profile_id` column — see §29).

---

## 5. Database Architecture

All new tables follow the established conventions: `gen_random_uuid()` PK, `timestamptz` UTC, `references profile(id) on delete cascade`, RLS enabled, `current_profile_id()` in policies.

### 5.1 `listing_comment`

```sql
create type comment_status_enum as enum ('visible', 'hidden_by_moderator', 'removed');

create table listing_comment (
  id              uuid primary key default gen_random_uuid(),
  listing_id      uuid not null references listing(id) on delete cascade,
  author_profile_id uuid not null references profile(id) on delete cascade,
  parent_comment_id uuid references listing_comment(id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 1000),
  body_hash       text not null,  -- sha256(normalized body) for spam detection
  path            text not null,  -- materialised path: '/<root>/<...>/<this>' (see §7)
  depth           smallint not null default 0 check (depth >= 0 and depth <= 50),
  status          comment_status_enum not null default 'visible',
  edited_at       timestamptz,
  deleted_at      timestamptz,
  like_count      integer not null default 0,   -- denormalised, maintained by trigger
  dislike_count   integer not null default 0,   -- denormalised, maintained by trigger
  reply_count     integer not null default 0,   -- denormalised, maintained by trigger
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- One top-level author per (listing, author) per body_hash within 60s — anti-spam
-- (enforced in service layer, not DB, to avoid time-window complexity in constraints)

create unique index idx_listing_comment_path on listing_comment(path);
create index idx_comment_listing on listing_comment(listing_id, created_at desc);
create index idx_comment_parent on listing_comment(parent_comment_id) where parent_comment_id is not null;
create index idx_comment_author on listing_comment(author_profile_id, created_at desc);
create index idx_comment_status on listing_comment(listing_id, status) where status = 'visible';
create index idx_comment_body_hash on listing_comment(author_profile_id, body_hash, created_at desc);
```

**Deletion policy:** Soft-delete (`deleted_at`) preserves the row with `body` replaced by a placeholder marker in the read layer. Descendant replies are **preserved** (not cascaded) — this protects conversation history. `on delete cascade` on `parent_comment_id` is a safety net for hard deletes only (admin purge), which are rare and audited. The read layer renders a `[deleted]` placeholder for soft-deleted parents while still showing children.

**Edit policy:** `edited_at` is set on first edit; subsequent edits update `body` and `edited_at`. No edit-history table in v1 (see §29 — unresolved). The `updated_at` trigger fires on every update.

### 5.2 `listing_reaction`

```sql
create type reaction_type_enum as enum ('like', 'dislike');

create table listing_reaction (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references listing(id) on delete cascade,
  profile_id   uuid not null references profile(id) on delete cascade,
  reaction     reaction_type_enum not null,
  created_at   timestamptz not null default now(),
  unique (listing_id, profile_id)  -- one active reaction per user per listing
);

create index idx_listing_reaction_listing on listing_reaction(listing_id, reaction);
```

Upsert with `onConflict: "listing_id,profile_id"` — changing like→dislike is an update, not insert+delete.

### 5.3 `comment_reaction`

```sql
create table comment_reaction (
  id           uuid primary key default gen_random_uuid(),
  comment_id   uuid not null references listing_comment(id) on delete cascade,
  profile_id   uuid not null references profile(id) on delete cascade,
  reaction     reaction_type_enum not null,
  created_at   timestamptz not null default now(),
  unique (comment_id, profile_id)
);

create index idx_comment_reaction_comment on comment_reaction(comment_id, reaction);
```

### 5.4 `comment_report`

```sql
create type comment_report_reason_enum as enum (
  'unrelated_advertisement',
  'spam',
  'fraudulent_promotion',
  'harassment',
  'abuse',
  'misleading_information',
  'inappropriate_content',
  'other'
);

create table comment_report (
  id                uuid primary key default gen_random_uuid(),
  comment_id        uuid not null references listing_comment(id) on delete cascade,
  reporter_profile_id uuid not null references profile(id) on delete cascade,
  reason            comment_report_reason_enum not null,
  description       text check (description is null or char_length(description) <= 1000),
  status            report_status_enum not null default 'open',  -- reuse existing enum
  assigned_to       uuid references profile(id) on delete set null,
  resolution_note   text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  resolved_at       timestamptz,
  unique (comment_id, reporter_profile_id)  -- one report per user per comment
);

create index idx_comment_report_comment on comment_report(comment_id);
create index idx_comment_report_status on comment_report(status);
```

### 5.5 `comment_moderation_action`

```sql
create type comment_moderation_action_enum as enum ('hide', 'unhide', 'remove', 'restore', 'warn_user');

create table comment_moderation_action (
  id            uuid primary key default gen_random_uuid(),
  comment_id    uuid not null references listing_comment(id) on delete cascade,
  moderator_clerk_user_id text not null,
  action        comment_moderation_action_enum not null,
  reason        text,
  created_at    timestamptz not null default now()
);

create index idx_comment_mod_action_comment on comment_moderation_action(comment_id, created_at desc);
```

### 5.6 `share_event`

```sql
create type share_method_enum as enum ('native', 'copy_link', 'whatsapp', 'other');

create table share_event (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references listing(id) on delete cascade,
  actor_profile_id uuid references profile(id) on delete set null,
  visitor_identifier text,  -- for anonymous, hashed IP+UA (same as listing_view)
  method       share_method_enum not null,
  created_at   timestamptz not null default now()
);

create index idx_share_event_listing on share_event(listing_id, created_at desc);
```

### 5.7 Denormalised counter triggers

`like_count`, `dislike_count`, `reply_count` on `listing_comment` are maintained by triggers on `comment_reaction` and `listing_comment` (insert/delete of children). This avoids `COUNT(*)` on every read. Triggers use `FOR EACH ROW` + atomic `UPDATE ... SET count = count ± 1` — safe under MVCC.

```sql
create or replace function update_comment_reaction_counts()
returns trigger language plpgsql as $$
begin
  if TG_OP = 'INSERT' then
    update listing_comment set
      like_count = like_count + case when NEW.reaction = 'like' then 1 else 0 end,
      dislike_count = dislike_count + case when NEW.reaction = 'dislike' then 1 else 0 end
    where id = NEW.comment_id;
  elsif TG_OP = 'DELETE' then
    update listing_comment set
      like_count = like_count - case when OLD.reaction = 'like' then 1 else 0 end,
      dislike_count = dislike_count - case when OLD.reaction = 'dislike' then 1 else 0 end
    where id = OLD.comment_id;
  end if;
  return null;
end; $$;
```

Listing-level reaction counts are computed on read via `COUNT(*)` (listings have fewer reactions than comments have reads; acceptable). If hot, add `like_count`/`dislike_count` to `listing` later.

---

## 6. Entity Relationship Explanation

```
listing (existing)
  ├── listing_comment (new)        — many comments per listing
  │     ├── listing_comment (self) — parent_comment_id → child replies (tree)
  │     ├── comment_reaction (new) — many reactions per comment
  │     ├── comment_report (new)   — many reports per comment
  │     └── comment_moderation_action (new) — many mod actions per comment
  ├── listing_reaction (new)       — many reactions per listing
  ├── share_event (new)            — many shares per listing
  └── report (existing)            — listing reports (unchanged)

profile (existing)
  ├── listing_comment.author_profile_id
  ├── listing_reaction.profile_id
  ├── comment_reaction.profile_id
  ├── comment_report.reporter_profile_id
  └── share_event.actor_profile_id

notification (existing)           — reused, related_entity_id points to comment/listing
audit_log (existing)               — reused, entity_type = 'listing_comment'
behavioural_event (existing)       — enum extended
```

**Key design decision:** Reactions are **split** into `listing_reaction` and `comment_reaction` rather than a polymorphic `reaction` table. Rationale:
- Hard foreign keys (`listing_id`, `comment_id`) → referential integrity guaranteed.
- RLS policies are simpler (no `target_type` discriminator).
- Indexes are smaller and faster.
- The cost is two near-identical services — acceptable given the strong integrity benefit.

---

## 7. Thread Hierarchy Design

### 7.1 Model: Hybrid adjacency-list + materialised path

Each comment stores both:
- `parent_comment_id` (adjacency list) — for direct parent lookups.
- `path` (materialised path) — e.g. `/<root_id>/<child_id>/<grandchild_id>/<this_id>` — for subtree retrieval and depth.
- `depth` — denormalised from `path` for cheap depth checks.

**Why hybrid:** Pure adjacency-list requires recursive CTEs for subtree fetch (expensive at depth). Pure materialised path makes parent updates (comment move — not needed here) costly. Since comments are never moved, the materialised path is write-once and read-many — ideal.

### 7.2 Maximum nesting depth

**`depth <= 50`** (DB check constraint). Rationale:
- 50 levels far exceeds any realistic Q&A thread (typical: 3–5).
- Bounds recursive query cost.
- Prevents malicious deep-nesting attacks.
- When the limit is reached, the API returns `422` with message: *"This thread has reached its maximum depth. Please reply to a higher comment in the conversation."* The UI disables the reply box on depth-50 comments and shows a hint.

### 7.3 Retrieval strategy

- **Top-level comments:** paginated `WHERE listing_id = $1 AND parent_comment_id IS NULL AND status = 'visible' ORDER BY created_at LIMIT $2 OFFSET $3`.
- **Replies for a comment:** `WHERE path LIKE $prefix || '%' AND depth = $parent_depth + 1 AND status = 'visible'` — single indexed query, no recursion. Loaded on-demand when the user expands a comment.
- **Full subtree (moderator view):** `WHERE path LIKE $prefix || '%'` — single query.

### 7.4 Path construction on insert

```sql
-- In the create-comment RPC/service:
path := COALESCE(parent.path, '') || '/' || NEW.id::text;
depth := COALESCE(parent.depth, 0) + 1;
```

`path` is built from the parent's path + the new comment's id. Since `id` is `gen_random_uuid()`, paths are unique.

### 7.5 Deletion behaviour

- **Soft-delete a parent:** set `deleted_at`. Children remain. Read layer shows `"[comment deleted]"` placeholder for the parent, children render normally below it.
- **Hard-delete (admin purge):** `on delete cascade` on `parent_comment_id` removes the subtree. This is rare, audited, and only available to `moderation:comment:decide` permission holders.
- **Rationale:** Preserving children protects legitimate conversation history and follows the principle of avoiding destructive cascading deletion without explicit justification.

---

## 8. Reaction Architecture

### 8.1 Rules (enforced by unique constraint + upsert)

1. One active reaction per actor per target (`unique (target_id, profile_id)`).
2. Like ↔ dislike is mutually exclusive — enforced by the unique constraint + upsert-on-conflict replacing the row.
3. Changing like→dislike is a single `UPDATE` (via upsert `onConflict`), not delete+insert — atomic, no stale counts.
4. Removing a reaction is a `DELETE` — trigger decrements the denormalised counter.
5. Counts are derived from DB rows (denormalised counters are a read optimisation, always backed by authoritative rows).

### 8.2 Polymorphic vs separate tables

**Separate tables** (`listing_reaction`, `comment_reaction`). See §6 rationale.

### 8.3 Dislike visibility

**Dislike counts are publicly visible.** Rationale:
- Transparency builds trust in marketplace sentiment.
- Hiding dislikes creates an asymmetric engagement signal that bad actors can still infer via timing.
- Harassment risk is mitigated by: (a) one-dislike-per-user constraint, (b) rate limiting, (c) reporting, (d) moderator ability to hide abusive dislike campaigns via comment moderation (the dislike itself is not removable, but a coordinated harassment comment thread is).

If business later decides to hide dislikes, it is a UI-only change — the data remains authoritative.

### 8.4 Concurrent reaction writes

The unique constraint `(target_id, profile_id)` serialises per-user reactions. Two concurrent requests from the same user resolve to the same final state via upsert. Counter triggers run inside the same transaction — MVCC guarantees consistency. No stale counts.

---

## 9. API Architecture

All routes follow the existing convention: `getSession()` → rate limit → Zod → service → error map.

### 9.1 Comment routes

| Method | Path | Purpose | Auth |
|---|---|---|---|
| `GET` | `/api/listings/[listingId]/comments` | Paginated top-level comments + counts | Public (listing must be visible) |
| `POST` | `/api/listings/[listingId]/comments` | Create top-level comment | Authenticated |
| `GET` | `/api/comments/[commentId]/replies` | Paginated replies for a comment | Public |
| `POST` | `/api/comments/[commentId]/replies` | Reply to a comment | Authenticated |
| `PATCH` | `/api/comments/[commentId]` | Edit own comment | Authenticated + owner |
| `DELETE` | `/api/comments/[commentId]` | Soft-delete own comment | Authenticated + owner |

### 9.2 Reaction routes

| Method | Path | Purpose | Auth |
|---|---|---|---|
| `PUT` | `/api/listings/[listingId]/reaction` | Set/switch/remove listing reaction | Authenticated |
| `PUT` | `/api/comments/[commentId]/reaction` | Set/switch/remove comment reaction | Authenticated |
| `GET` | `/api/listings/[listingId]/reaction` | Get caller's reaction + aggregate counts | Public (counts) / Auth (own state) |

### 9.3 Report routes

| Method | Path | Purpose | Auth |
|---|---|---|---|
| `POST` | `/api/comments/[commentId]/reports` | Report a comment | Authenticated |

(Listing reports remain at `/api/listings/[id]/report` — unchanged.)

### 9.4 Share route

| Method | Path | Purpose | Auth |
|---|---|---|---|
| `POST` | `/api/listings/[listingId]/share` | Record share event | Public (visitor_identifier) / Auth |

### 9.5 Moderation routes

| Method | Path | Purpose | Auth |
|---|---|---|---|
| `GET` | `/api/admin/comments/reports` | Comment report queue | Moderator+ |
| `POST` | `/api/admin/comments/[commentId]/decision` | Hide/remove/restore comment | Moderator+ |

### 9.6 Request/response contracts (examples)

**POST `/api/listings/[listingId]/comments`**
```jsonc
// Request
{ "body": "Is this maize still available?" }
// 201 Response
{ "id": "...", "listingId": "...", "authorProfileId": "...",
  "body": "Is this maize still available?", "depth": 0,
  "path": "/<id>", "createdAt": "...", "editedAt": null,
  "likeCount": 0, "dislikeCount": 0, "replyCount": 0 }
// 422 Response (filter rejected)
{ "error": "Your comment could not be posted. Please review our community guidelines." }
// 422 Response (depth limit)
{ "error": "This thread has reached its maximum depth." }
```

**PUT `/api/listings/[listingId]/reaction`**
```jsonc
// Request
{ "reaction": "like" }   // or "dislike" or null to remove
// 200 Response
{ "reaction": "like", "likeCount": 12, "dislikeCount": 3 }
```

**Filter rejection responses never reveal which pattern matched** — the message is generic to prevent adversarial probing (see §20).

---

## 10. Service-Layer Architecture

New services follow the existing four-layer separation. No business logic in UI or API routes.

### 10.1 `comment.service.ts`

```
createComment(session, listingId, body, parentCommentId?)
  → verify listing is publicly visible (status=active, moderation=approved, not expired, not deleted)
  → verify parent exists and belongs to same listing (if parentCommentId)
  → verify depth < 50 (if parent)
  → run content filter (§20) → reject or flag
  → compute path/depth
  → insert listing_comment
  → fire behavioural event (comment_posted)
  → create notification to listing owner (if commenter ≠ owner)
  → create notification to parent comment author (if reply and replier ≠ parent author)
  → return comment

editComment(session, commentId, newBody)
  → fetch comment → verify author_profile_id === session.profile.id
  → run content filter on newBody
  → update body, body_hash, edited_at = now()

deleteComment(session, commentId)
  → fetch comment → verify author_profile_id === session.profile.id OR moderator
  → soft-delete: set deleted_at

getTopLevelComments(listingId, page, pageSize)
  → verify listing visible
  → paginated query (parent_comment_id IS NULL, status='visible', deleted_at IS NULL)

getReplies(commentId, page, pageSize)
  → paginated query (parent_comment_id = commentId, status='visible')
```

### 10.2 `reaction.service.ts`

```
setListingReaction(session, listingId, reaction)
  → verify listing visible
  → upsert listing_reaction (onConflict listing_id,profile_id)
  → return aggregate counts

setCommentReaction(session, commentId, reaction)
  → verify comment visible (and parent listing visible)
  → upsert comment_reaction
  → return aggregate counts
```

### 10.3 `share.service.ts`

```
recordShareEvent(listingId, method, session?, visitorIdentifier?)
  → verify listing visible
  → insert share_event
  → return canonical URL (no duplicate listing created)
```

### 10.4 `comment-moderation.service.ts`

```
getReportQueue(session, page, pageSize)
  → requirePermission(session, "moderation:comment:read")
  → paginated comment_report join listing_comment

decideComment(session, commentId, action, reason)
  → requirePermission(session, "moderation:comment:decide")
  → update comment status (hide/remove/restore)
  → insert comment_moderation_action
  → writeAuditLog
  → createNotification to comment author
```

### 10.5 `comment-filter.service.ts` (§20)

Server-only. Never exposed to the browser. Returns `{ allowed: boolean, flagged: boolean }`.

### 10.6 Validation schemas (`schemas/comment.schema.ts`, `schemas/reaction.schema.ts`)

```typescript
export const createCommentSchema = z.object({
  body: z.string().min(1).max(1000).trim(),
  parentCommentId: z.string().uuid().optional(),
});
export const reactionSchema = z.object({
  reaction: z.enum(["like", "dislike"]).nullable(),
});
```

---

## 11. Frontend Component Architecture

All components use CSS Modules, Lucide icons, TanStack Query for server state. No Tailwind.

### 11.1 Component tree

```
<ListingInteractionSection listingId slug>        (Server Component wrapper)
  ├── <ReactionRow listingId initialCounts initialOwnReaction>   (client)
  │     ├── <ReactionButton type="like" />
  │     └── <ReactionButton type="dislike" />
  ├── <ShareButton listingId slug />               (client)
  └── <CommentSection listingId>                  (client)
        ├── <CommentComposer onSubmit />
        ├── <CommentList>
        │     └── <CommentItem>
        │           ├── <CommentAuthor />
        │           ├── <CommentBody />
        │           ├── <ReactionRow commentId />
        │           ├── <CommentActions>           (edit/delete/reply — owner-gated)
        │           ├── <ReportCommentButton />
        │           └── <ReplyThread>             (lazy-loaded, expand/collapse)
        │                 ├── <CommentComposer parentCommentId />
        │                 └── <CommentList> ...   (recursive)
        └── <LoadMore />                          (pagination)
```

### 11.2 Key behaviours

- **`CommentSection`** fetches top-level comments via TanStack Query (`GET /api/listings/[id]/comments`). Pagination via "Load more" button (not infinite scroll — predictable, accessible).
- **`CommentItem`** renders recursively for replies. Replies are fetched on expand (`GET /api/comments/[id]/replies`) — not loaded eagerly.
- **`ReactionRow`** is optimistic: update local state immediately, rollback on error. Same pattern as `FavoriteButton`.
- **`ShareButton`** uses `navigator.share` where available, falls back to clipboard copy + WhatsApp `wa.me` link. Records the share event on success.
- **`CommentActions`** only renders edit/delete for `authorProfileId === session.profile.id`. Server enforces ownership regardless.
- **`ReportCommentButton`** opens `ReportCommentModal` (pattern from `ReportListingModal`).
- **Edited indicator:** if `editedAt !== null`, show "(edited)".
- **Deleted placeholder:** if `deletedAt !== null`, render `"[comment deleted]"` with children still visible.

### 11.3 Loading / empty / error states

- Loading: skeleton comment shapes (reuse `EmptyState` pattern).
- Empty: "No comments yet. Start the discussion."
- Error: "Couldn't load comments. Retry." with retry button.

### 11.4 Mobile

The interaction section stacks vertically on mobile (existing `page.module.css` grid → single column at breakpoint). Comment composer is full-width. Reaction row wraps. No separate mobile layout.

---

## 12. Listing Integration Strategy

### 12.1 Single reusable section

One `<ListingInteractionSection>` mounted on **every** listing detail page. The four marketplace categories (Produce, Products, Services, Institutions) currently have **separate** detail pages:

- `/listings/[slug]` — Produce/Products (unified listing table).
- `/services/[id]` — Services.
- `/institutions/[id]` — Institutions.

**Decision:** Mount `<ListingInteractionSection>` on `/listings/[slug]` first (covers Produce + Products, the largest surface). For Services and Institutions, the interaction section is **deferred to a later phase** (see §27 Phase 4 note) because they use different tables (`service_offering`, `institutional_offering`) and would require either a polymorphic `target_id`/`target_type` comment table or parallel `service_offering_comment` / `institutional_offering_comment` tables. The contract requires consistency, but the **initial** implementation should not over-engineer polymorphism before the listing-table interaction is proven. The spec's "every published listing" requirement is satisfied progressively.

### 12.2 Visibility gating

`<ListingInteractionSection>` receives the listing's `status` and `moderation_status` and `deleted_at`. It renders **nothing** (not even a disabled state) unless the listing is publicly visible. Draft, expired, suspended, deleted, and pending-review listings show no interaction section. This is enforced both in the Server Component (don't render) and in the API (reject interaction attempts).

### 12.3 Placement

Below the description/specifications, above "More in this category" — the discussion belongs to the listing, not to discovery. The reaction row + share button sit at the top of the section (immediately actionable), comments below.

---

## 13. Security Model

### 13.1 Authentication

- Comment creation, reply, edit, delete, reaction, report: **authenticated only**. `getSession()` returns null → 401.
- Comment/reaction **reads**: public (if parent listing is visible).
- Share event recording: public (anonymous via `visitor_identifier`) or authenticated.

### 13.2 Authorisation matrix

| Action | Who | Enforcement |
|---|---|---|
| Read comments on visible listing | Anyone | RLS + listing visibility predicate |
| Create comment | Authenticated | RLS insert: `author_profile_id = current_profile_id()` |
| Reply to comment | Authenticated | Same + parent exists + depth < 50 |
| Edit comment | Author only | Service: `author_profile_id === session.profile.id` |
| Delete comment | Author OR moderator | Service check + `moderation:comment:decide` |
| React to listing/comment | Authenticated | RLS insert: `profile_id = current_profile_id()` |
| Report comment | Authenticated (not own comment) | Service: `reporter !== author` |
| Moderate comment | Moderator+ | `requirePermission(session, "moderation:comment:decide")` |
| Share listing | Anyone | No auth gate; analytics only |

**Listing owner cannot edit/delete another user's comment.** Owning the listing does not confer comment moderation rights. Only `moderator`/`admin` roles can hide/remove others' comments.

### 13.3 Service-role hardening

Where the service-role client is used (e.g., moderator actions, notification creation), authorisation is re-imposed in TypeScript **before** the DB call. The service-role client bypasses RLS — the service code is the trust boundary. This mirrors the existing `moderation.service.ts` pattern.

### 13.4 Input trust

- `author_profile_id`, `profile_id`, `reporter_profile_id` are **never** taken from the request body. They are always `session.profile.id`.
- `listing_id`, `comment_id`, `parent_comment_id` are path params (validated as UUID by Zod).
- `body` is Zod-validated (1–1000 chars, trimmed).

---

## 14. RLS Policies and Authorisation Requirements

### 14.1 `listing_comment`

```sql
alter table listing_comment enable row level security;

-- Public can read comments on visible listings
create policy "public read comments on visible listings"
  on listing_comment for select
  using (
    status = 'visible'
    and deleted_at is null
    and exists (
      select 1 from listing
      where listing.id = listing_comment.listing_id
        and listing.status = 'active'
        and listing.moderation_status = 'approved'
        and (listing.expires_at is null or listing.expires_at > now())
        and listing.deleted_at is null
    )
  );

-- Author can read own comments even if hidden/removed (for their view)
create policy "author read own comments"
  on listing_comment for select
  to authenticated
  using (author_profile_id = current_profile_id());

-- Authenticated can insert own comments
create policy "author insert own comments"
  on listing_comment for insert
  to authenticated
  with check (author_profile_id = current_profile_id());

-- Author can update own comments (edit body, soft-delete)
create policy "author update own comments"
  on listing_comment for update
  to authenticated
  using (author_profile_id = current_profile_id())
  with check (author_profile_id = current_profile_id());

-- Moderators can update (hide/remove/restore) — service-role enforces permission
-- (No RLS policy for moderator update; service-role bypasses RLS and checks permission in code.)
```

### 14.2 `listing_reaction` / `comment_reaction`

```sql
-- Public read (counts): anyone can read reactions on visible targets
create policy "public read listing reactions"
  on listing_reaction for select using (true);

-- Owner manage: profile_id = current_profile_id()
create policy "owner manage listing reactions"
  on listing_reaction for all
  to authenticated
  using (profile_id = current_profile_id())
  with check (profile_id = current_profile_id());
```

(Same shape for `comment_reaction`. Comment reaction reads are public but the service layer filters to comments on visible listings.)

"</think>The file was written but the content may have been truncated by the tool's output limit. Let me verify the file was written completely and append the remaining sections.<tool_call>bash