<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
---

# Agrilink Kenya — Project Conventions

## Stack (fixed — do not substitute)

- **Framework:** Next.js 16 App Router (Server Components by default; `"use client"` only for interactivity)
- **Language:** TypeScript strict (`strict: true`, `noUncheckedIndexedAccess: true` — no `any` anywhere)
- **Styling:** CSS Modules only. **No Tailwind.** Design tokens live in `src/styles/tokens.css`; components use `*.module.css`. No hardcoded hex/rgb in component CSS.
- **Database:** Supabase PostgreSQL (single database). **No MongoDB, no Redis, no BullMQ, no separate Express backend.**
- **Auth:** Clerk v7 (native Clerk-Supabase integration). `<SignedIn>`/`<SignedOut>` were removed in Clerk v7 — use `useAuth()` / `useUser()` hooks instead. Admin role stored in Clerk public metadata as `role: 'admin'`; always verify server-side.
- **Client state:** TanStack Query (`getQueryClient()` from `src/lib/query-client.ts`)
- **HTTP:** Axios shared instance (`apiClient` from `src/lib/axios-client.ts`)
- **Forms:** React Hook Form + Zod (`@hookform/resolvers`)
- **Icons:** Lucide React (tree-shaken via `experimental.optimizePackageImports`)
- **Payments:** Safaricom Daraja M-Pesa (server-side only; never expose credentials to browser)
- **Hosting:** Vercel (cron jobs defined in `vercel.json`)

## Naming conventions

- **Files:** kebab-case with dot-notation — `listing-card.tsx`, `payment.service.ts`, `callback.schema.ts`
- **DB tables/columns:** snake_case — `listing_status_history`, `created_at`
- **Env vars:** SCREAMING_SNAKE_CASE — `DARAJA_CONSUMER_KEY`, `CLERK_WEBHOOK_SECRET`. Server-only vars must NOT be prefixed with `NEXT_PUBLIC_`.
- **CSS classes:** camelCase or kebab-case in CSS Modules

## Architecture rules

1. **Four-layer separation:** UI (`components/`) / Service (`services/`) / Data Access (`lib/supabase/`) / Validation (`schemas/`). Business logic never in UI components.
2. **No secrets in browser:** `SUPABASE_SERVICE_ROLE_KEY`, `CLERK_SECRET_KEY`, `DARAJA_*` are server-only. `src/lib/env.ts` validates via Zod at first access.
3. **RLS on every table:** every migration that creates a table includes RLS policies. Never trust the browser for authorization.
4. **Zod at every input boundary:** API request bodies, form submissions, webhook payloads, callback payloads.
5. **UTC timestamps:** `timestamptz` columns store UTC; UI displays East Africa Time (UTC+3).
6. **Monetary precision:** `numeric(12,2)` — never floating-point for money.
7. **Server-side publication:** the frontend can never publish a listing by submitting `status: 'active'`. Payment and publication decisions are server-only.

## Verification commands

```bash
npm run typecheck   # tsc --noEmit (strict)
npm run lint        # eslint
npm run build       # next build
npm run dev         # next dev
npx supabase start  # local Supabase stack
npx supabase db reset  # apply migrations
```

Run `npm run typecheck && npm run build` before declaring any phase complete.

## Spec artifacts

- Requirements: `../.codeartsdoer/specs/agrilink_kenya/spec.md`
- Design: `../.codeartsdoer/specs/agrilink_kenya/design.md`
- Tasks: `../.codeartsdoer/specs/agrilink_kenya/tasks.md`
