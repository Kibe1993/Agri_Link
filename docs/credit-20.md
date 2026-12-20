# Credit System Investigation Report — Agrilink Kenya

**Date:** 2026-12-20
**Scope:** End-to-end audit of the credit/token publication system across all listing categories, focusing on double-spend prevention, double-fulfilment prevention, race-condition safety, and client-side publication prevention.
**Status:** Production system audited against migrations through 00000000000182.

---

## 1. Executive Summary

The Agrilink credit system is **architecturally sound**. Publication is gated by a single `SECURITY DEFINER` RPC (`authorise_publication`) that is callable only by the service role. A three-layer concurrency firewall prevents double-spend and double-publication. Credits apply uniformly across all commercial listing categories (produce, livestock, inputs, equipment, services) — there is no per-category branching, which is correct by design.

**No critical vulnerabilities found.** Two low-severity items identified for cleanup (dead code, one erroneous historical transaction record).

---

## 2. Credit System Architecture

### 2.1 The Single Publication Gateway

All listing publication flows through one RPC:

```
authorise_publication(p_listing_id, p_profile_id, p_actor, p_method, ...)
```

- **Migration:** `00000000000178_fix_credit_concurrency_for_update_wait.sql`
- **Language:** `plpgsql`, `SECURITY DEFINER`, `search_path = public, extensions, pg_catalog`
- **Access:** `revoke ... from public, anon, authenticated; grant ... to service_role;`
- **Returns:** `uuid` (the listing ID on success)

This RPC is the **only** mechanism that transitions a listing from `draft`/`awaiting_payment` to `active`. No client component or authenticated-role caller can invoke it directly — it is called exclusively from server-side service code using the Supabase service-role client.

### 2.2 Four Authorisation Methods

| Method | When used | Credit consumed? | Payment required? |
|---|---|---|---|
| `credits` | Farmer/supplier has pre-purchased credits | Yes (1 credit) | No (already paid via credit bundle) |
| `direct_payment` | Single-listing M-Pesa payment verified | No | Yes (verified at call time) |
| `free_entitlement` | Community listing or zero-fee commercial | No | No |
| `admin_exemption` | Admin approves via moderation queue | No | No (audit logged to `admin_bypass_audit`) |

### 2.3 Publication Flow (server-side, `src/app/api/listings/[id]/publish/route.ts`)

```
1. Fetch listing; reject if status ∉ {draft, awaiting_payment}
2. If adminBypass → authorise_publication(method=admin_exemption) [requires admin:credits:bypass]
3. If commercial_classification ≠ true → authorise_publication(method=free_entitlement)
4. Evaluate publication conditions (media, profile, etc.)
5. If credits_remaining ≥ 1 → authorise_publication(method=credits)     ← credits-first
6. If useSubscription → authorise_publication(method=credits, subscription_id=...)
7. If fee == 0 → authorise_publication(method=free_entitlement)
8. Otherwise → initiatePayment(credit_package) → M-Pesa STK push       ← payment path
```

**Credits-first policy:** The API attempts credit consumption (step 5) before initiating payment (step 8). This ensures credits are always used before charging M-Pesa.

### 2.4 Auto-Publish on Credit Bundle Payment

When a `credit_bundle` payment is fulfilled (`payment.service.ts:357-379`), the system auto-publishes the pending listing using a credit:

```typescript
if (payment.payment_purpose === "credit_bundle" && payment.metadata?.listing_id) {
  await supabase.rpc("authorise_publication", {
    p_listing_id: listingId,
    p_profile_id: payment.profile_id,
    p_actor: "system",
    p_method: "credits",
  });
}
```

This is the second entry point for credit consumption — it fires when the M-Pesa callback confirms a credit-bundle purchase that was initiated from the publish route's payment path (step 8 above). The `Publication already satisfied` error is gracefully handled (idempotent).

---

## 3. Pricing Brackets and Token Rates

### 3.1 Bracket Configuration

Credits apply to **all commercial listings** regardless of category. Pricing is resolved via `bracket_token_rate` keyed by `commercial_bracket_id` + `posting_activity`:

| Bracket | Activities | Token rate (KES) | Credit cost |
|---|---|---|---|
| `farmer_producer` | `sell_produce`, `sell_livestock` | 90 | 1 |
| `supplier_dealer` | `advertise_inputs` | 40 | 1 |
| `supplier_dealer` | `advertise_equipment` | 150 | 1 |
| `service_provider` | `offer_service` | 150 | 1 |

**Key invariant:** `credit_cost = 1` for all brackets (fixed by migration `00000000000179_fix_credit_cost_per_publication.sql`). One credit = one listing publication, regardless of bracket. The `credit_cost` field is distinct from `credit_package.credits` (the bundle size — e.g., 3 credits for 90 KES).

### 3.2 Category Coverage

| Category | Listing type | Commercial? | Goes through credits? |
|---|---|---|---|
| Produce (sell_produce) | produce | Yes | Yes |
| Livestock (sell_livestock) | produce | Yes | Yes |
| Inputs (advertise_inputs) | products | Yes | Yes |
| Equipment (advertise_equipment) | products | Yes | Yes |
| Services (offer_service) | services | Yes | Yes |
| Community listings | marketplace | No | No (free_entitlement) |
| Service offerings | services | N/A | No (separate RPC: `transition_service_offering_status`) |
| Institutional offerings | services | N/A | No (separate RPC: `transition_institutional_offering_status`) |

**Service offerings and institutional offerings** do NOT use the credit system. They have their own status-transition RPCs (`transition_service_offering_status`, `transition_institutional_offering_status`) and are published by admin moderation approval without credit consumption.

### 3.3 Pricing Resolution in the RPC

The `authorise_publication` RPC resolves pricing as follows (lines 124-159):

1. If `commercial_bracket_id` + `posting_activity` → look up `bracket_token_rate`
2. If `commercial_bracket_id` only → look up any active rate for that bracket
3. If `credit_cost` is null → fall back to `pricing_config['publication_credit_cost_default']`, then to hardcoded `1`
4. If `token_rate` is null → fall back to `pricing_config['listing_fee_standard']`, then to hardcoded `100`

The resolved values are captured in `pricing_snapshot` JSONB on the listing row for audit trail.

---

## 4. Double-Spend Prevention (Three-Layer Concurrency Firewall)

### Layer 1: Listing-Level Lock + Idempotency Check

```sql
select * into v_listing from listing where id = p_listing_id for update;
-- ...
if v_listing.authorisation_method is not null then
  raise exception 'Publication already satisfied';
end if;
```

- `FOR UPDATE` on the listing row **serializes** all publication attempts on the same listing.
- `authorisation_method IS NOT NULL` check makes publication **idempotent** — a second call for an already-published listing raises `Publication already satisfied`.
- This prevents double-publication of the **same listing** by concurrent requests.

### Layer 2: Credit-Level Lock (FOR UPDATE wait)

```sql
select id, credits_remaining into v_credit_id, v_current_remaining
from listing_credit
where profile_id = p_profile_id and credits_remaining > 0
order by created_at asc
for update
limit 1;
```

- `FOR UPDATE` (without `SKIP LOCKED`) on the `listing_credit` row.
- Concurrent requests for **different listings** but the **same credit row** serialize: Request A locks → decrements 3→2 → commits; Request B waits → re-reads → sees 2 → decrements 2→1 → commits. Both succeed.
- **Migration 178 fixed a false-negative bug:** the previous `SKIP LOCKED` caused Request B to skip the locked row and fail with "No credits available" even though credits were sufficient.
- This prevents double-spend across multiple listings sharing one credit pool.

### Layer 3: DB-Level CHECK Constraint

```sql
alter table listing_credit add constraint listing_credit_remaining_non_negative
  check (credits_remaining >= 0);
```

- Even if application logic or a race condition attempted to over-decrement, the database rejects it.
- This is the **last-resort backstop** — a hard physical constraint that makes double-spend physically impossible at the storage level.

### Audit Trail

Every credit consumption inserts a `credit_transaction` record:

```sql
insert into credit_transaction (credit_id, listing_id, transaction_type, amount)
values (v_credit_id, p_listing_id, 'consumption', -v_credit_cost);
```

This provides a complete audit trail of every credit consumed, by whom, for which listing, and when.

---

## 5. Double-Fulfilment Prevention (Payment Side)

When an M-Pesa callback confirms a payment, `fulfil_payment` RPC executes. Multiple defences prevent double-fulfilment:

### 5.1 Fulfilment Status Early-Return

The RPC checks `fulfilment_status` at the top and returns early if already fulfilled — idempotent by design.

### 5.2 Payment Row Lock

```sql
select * from payment where id = p_payment_id for update;
```

Serializes concurrent callback processing on the same payment.

### 5.3 Unique Constraints

| Constraint | Purpose |
|---|---|
| `provider_receipt_number` UNIQUE | Prevents the same M-Pesa receipt from being processed twice |
| `idempotency_key` UNIQUE | Prevents duplicate callback submissions with the same key |
| `payment_active_per_listing_purpose` (partial UNIQUE index) | One active payment per listing per purpose |

### 5.4 Payment Status Transition Trigger

A DB trigger prevents status flip-flop (e.g., `successful` → `pending`), ensuring a confirmed payment cannot be un-confirmed.

### 5.5 Payload-Hash Dedup in `processCallback`

The callback handler (`payment.service.ts:processCallback`) computes a hash of the raw payload and deduplicates — if the same callback arrives twice (network retry), the second is a no-op.

---

## 6. Client-Side Publication Prevention

### 6.1 Trigger: `enforce_listing_state_not_client_set`

A database trigger blocks non-service-role updates to publication-sensitive columns:

- `authorisation_method`
- `publication_state`
- `payment_state`
- `entitlement_state`
- `published_at`
- `expires_at` (when set by publication)

Only the service role (via `authorise_publication` RPC) can set these columns. A client using the anon or authenticated key cannot publish a listing by any direct update.

### 6.2 RLS on Credit Tables

`listing_credit` and `credit_transaction` have RLS policies that allow authenticated users to read their own rows but NOT to insert, update, or delete. Credit mutation is exclusively via `SECURITY DEFINER` RPCs callable only by the service role.

### 6.3 API Route Enforcement

The publish API route (`src/app/api/listings/[id]/publish/route.ts`):

1. Requires a valid session (`getSession()`)
2. Fetches the listing and verifies ownership (via the RPC's `seller_profile_id <> p_profile_id` check)
3. Rate-limits the endpoint (`enforceRateLimit`)
4. Validates input with Zod (`publishSchema`)
5. Calls `authorisePublication()` which uses the service-role client

No path exists for a client to set `status: "active"` directly.

---

## 7. Admin Approval Path (No Credit Consumption)

When an admin approves a listing via the moderation queue (`moderation.service.ts:247-256`):

```typescript
if (input.decision === "approve") {
  const bypassReason = input.reason ?? "Admin moderation approval";
  await supabase.rpc("authorise_publication", {
    p_listing_id: listingId,
    p_profile_id: session.profile.id,
    p_actor: session.clerkUserId,
    p_method: "admin_exemption",
    p_bypass_reason: bypassReason,
  });
}
```

- Uses `admin_exemption` method — **no credit is consumed**.
- An `admin_bypass_audit` record is created with the admin's profile ID, listing ID, and reason.
- Requires `admin:credits:bypass` permission (checked in `publication-authorisation.service.ts:46` and the API route:94).
- The RPC allows `admin_exemption` from statuses `draft`, `awaiting_payment`, `pending_review`, `payment_processing` (broader than non-admin methods, which only allow `draft` and `awaiting_payment`).

---

## 8. Dead Code Identification

The following functions in `src/services/credit.service.ts` have **zero callers** outside their own file:

| Function | Lines | Status | Notes |
|---|---|---|---|
| `consumeCredit` | 53-68 | Dead | Calls `consume_credit_atomic` RPC, which is only called from here. All live flows use `authorise_publication`. |
| `publishWithCredit` | 70-93 | Dead | Calls `consume_credit_and_publish` RPC (legacy, superseded by `authorise_publication`). |
| `publishWithAdminBypass` | 95-117 | Dead | Also calls legacy `consume_credit_and_publish` RPC. |
| `useCreditForListing` | 119-121 | Dead | One-liner wrapper around `publishWithCredit`. |

**Live functions** in `credit.service.ts` (still used):
- `getCredits` — called from publish route and credit dashboard
- `getCreditBalance` — called from pricing UI
- `getCreditTransactions` — called from credit history UI

**Why these are safe to remove:** All live publication flows — including admin bypass — go through the `authorisePublication` wrapper in `publication-authorisation.service.ts`, which calls the `authorise_publication` RPC. The dead functions call the **legacy** `consume_credit_and_publish` / `consume_credit_atomic` RPCs, which have zero live callers. Specifically:

- **Admin bypass** is handled by the publish API route (`route.ts:93-121`) calling `authorisePublication(session, id, "admin_exemption", ...)` and by moderation approval (`moderation.service.ts:247-256`) calling the `authorise_publication` RPC directly with `p_method: "admin_exemption"`. Neither uses `publishWithAdminBypass`.
- **Credit consumption** is handled by the publish API route (`route.ts:147-162`) calling `authorisePublication(session, id, "credits")` and by auto-publish on payment fulfilment (`payment.service.ts:357-379`). Neither uses `consumeCredit` or `publishWithCredit`.

**Recommendation:** Remove the four dead functions and the legacy `consume_credit_atomic` / `consume_credit_and_publish` RPCs in a future migration. They pose no security risk (they're service-role only and uncalled), but they create confusion and maintenance burden. Removing them does **not** affect admin bypass, credit consumption, or any other publication capability.

---

## 9. Current Production Credit State

As of 2026-12-20, for the primary test user (profile `a592f0ad-343c-43c0-acc9-d92f65696edc`):

| Metric | Value |
|---|---|
| `listing_credit` rows | 1 |
| `credits_purchased` | 3 |
| `credits_remaining` | 2 |
| Credits consumed | 1 (for "Pig for Pork" listing) |

**Historical anomaly:** The `credit_transaction` log contains an erroneous consumption record of `-3` from before migration 179 fixed `credit_cost` (it was incorrectly set to the package size of 3 instead of 1 per publication). This was corrected manually by restoring 2 credits. The transaction record remains as an audit artifact. No current impact — migration 179 ensures all future consumptions are `-1`.

---

## 10. Security Assessment

### 10.1 Threat Model Coverage

| Threat | Defence | Status |
|---|---|---|
| Double-spend (same credit, concurrent requests) | FOR UPDATE wait on `listing_credit` + CHECK constraint | ✅ Protected |
| Double-publication (same listing, concurrent requests) | FOR UPDATE on listing + `authorisation_method IS NOT NULL` | ✅ Protected |
| Double-fulfilment (same payment, concurrent callbacks) | `fulfilment_status` early-return + FOR UPDATE + unique constraints | ✅ Protected |
| Client-side publication (bypassing payment) | `enforce_listing_state_not_client_set` trigger + RLS + service-role-only RPC | ✅ Protected |
| Privilege escalation (non-admin using admin_exemption) | `requirePermission(session, "admin:credits:bypass")` + RPC ownership check | ✅ Protected |
| Cross-user publication (publishing another's listing) | RPC checks `seller_profile_id <> p_profile_id` | ✅ Protected |
| Replay attack (resubmitting callback) | Payload-hash dedup + `provider_receipt_number` unique | ✅ Protected |
| Credit underflow (negative balance) | `CHECK (credits_remaining >= 0)` DB constraint | ✅ Protected |

### 10.2 Recommendations

**Low priority (cleanup):**
1. Remove dead code: `consumeCredit`, `publishWithCredit`, `publishWithAdminBypass`, `useCreditForListing` in `credit.service.ts`.
2. Remove legacy RPCs: `consume_credit_atomic`, `consume_credit_and_publish` (superseded by `authorise_publication`).
3. Consider annotating the erroneous historical `credit_transaction` record with a corrective note (or leave as audit artifact — current approach is acceptable).

**No action needed:**
- Race condition handling is correct after migration 178.
- `credit_cost = 1` invariant is correct after migration 179.
- All publication paths route through `authorise_publication`.
- Admin approval correctly uses `admin_exemption` without consuming credits.
- Credits-first policy is enforced at both the API layer and the payment-fulfilment layer.

---

## 11. File Reference

| File | Role |
|---|---|
| `supabase/migrations/00000000000178_fix_credit_concurrency_for_update_wait.sql` | `authorise_publication` + `consume_credit_atomic` RPCs (current) |
| `supabase/migrations/00000000000179_fix_credit_cost_per_publication.sql` | `credit_cost = 1` fix |
| `src/services/publication-authorisation.service.ts` | Service-layer wrapper for `authorise_publication` RPC |
| `src/app/api/listings/[id]/publish/route.ts` | Publication API endpoint (credits-first policy) |
| `src/services/payment.service.ts:357-379` | Auto-publish on credit-bundle payment fulfilment |
| `src/services/credit.service.ts` | Credit query functions + dead code |
| `src/services/moderation.service.ts:247-256` | Admin approval via `admin_exemption` |
| `src/lib/supabase/service-role.ts` | Service-role Supabase client ( sole accessor of `authorise_publication`) |

---

## 12. Conclusion

The credit system is **production-safe**. The three-layer concurrency firewall (listing lock + credit lock + CHECK constraint) provides defense-in-depth against double-spend. The single-gateway design (`authorise_publication` RPC) ensures all publication paths are auditable and controlled. Client-side publication is prevented at the database level (trigger + RLS), not merely at the API level. The only actionable items are dead-code cleanup, which has no security impact.