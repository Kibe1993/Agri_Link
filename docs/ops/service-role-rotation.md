# Service Role Key Rotation Runbook

> **Purpose:** Step-by-step procedure for rotating the Supabase `service_role` key.
> **When to use:** After any suspected key exposure, as part of regular key hygiene, or when directed by security policy.
> **Estimated downtime:** ~5 minutes (single Vercel redeploy).

## Prerequisites

- Access to Supabase dashboard (project `agri_link`)
- Access to Vercel project (admin or deployer role)
- `SUPABASE_SERVICE_ROLE_KEY` env var is server-only (never prefixed with `NEXT_PUBLIC_`)

## Procedure

### Step 1 — Generate new key in Supabase dashboard

1. Navigate to https://supabase.com/dashboard → select project `agri_link`
2. Go to Project Settings → API
3. Under "Service Role Key", click **Regenerate**
4. Copy the new key (starts with `eyJ...`) — it will not be shown again

### Step 2 — Update Vercel environment variable

1. Navigate to Vercel project → Settings → Environment Variables
2. Find `SUPABASE_SERVICE_ROLE_KEY`
3. Replace the value with the new key from Step 1
4. Ensure it is **NOT** marked as "Public" (no `NEXT_PUBLIC_` prefix)
5. Save

### Step 3 — Redeploy

1. Trigger a new deployment (Vercel → Deployments → Redeploy, or push a commit)
2. Wait for build to complete (~2-3 minutes)
3. Verify deployment status is "Ready"

### Step 4 — Verify backend functions

Run these checks against the live deployment:

```bash
# Verify the API responds (should return 200, not 500)
curl -s -o /dev/null -w "%{http_code}" https://your-domain.com/api/health

# Verify a service-role-dependent operation works
# (e.g., admin overview endpoint requires service-role queries)
curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer <clerk-token>" https://your-domain.com/api/admin/overview
```

Expected: HTTP 200 for both. If 500, the key is incorrect or not propagated — repeat Steps 2-3.

### Step 5 — Revoke old key

1. Return to Supabase dashboard → Project Settings → API
2. The old service role key is now inactive (regeneration invalidates it)
3. Verify: any attempt to use the old key should fail with `401 Unauthorized`

### Step 6 — Verify no code leaks the key

```bash
# Should only appear in env.ts (validation schema)
grep -r "SUPABASE_SERVICE_ROLE_KEY" src/ | grep -v "env.ts"
# Expected: no output

# Should never be NEXT_PUBLIC prefixed
grep -r "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE" .
# Expected: no output
```

## Post-rotation checklist

- [ ] New key is set in Vercel
- [ ] Deployment is "Ready"
- [ ] API health check returns 200
- [ ] Admin endpoints return 200
- [ ] Old key is revoked (confirmed in Supabase dashboard)
- [ ] No code references the key outside `src/lib/env.ts`
- [ ] No `NEXT_PUBLIC_` prefix on the env var

## Rollback

If the new key causes issues:
1. In Supabase dashboard, regenerate the key again (this creates a third key)
2. Update Vercel with the third key
3. Redeploy

There is no "undo" for key regeneration — the old key is permanently invalidated.

## Security notes

- The `service_role` key bypasses all RLS policies. It must never reach the browser.
- All server-side Supabase clients use `getSupabaseServiceRole()` from `src/lib/supabase/service-role.ts`, which reads the key from `env.ts` at first access.
- The key is validated by Zod in `src/lib/env.ts` as a required string.
- If the key was committed to git history, rotate immediately and consider force-pushing to remove the commit (coordinate with team first).