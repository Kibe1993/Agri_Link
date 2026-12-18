# Environment Variables

This document lists all environment variables required by the Agrilink application.
**No real credentials are included here.** Obtain values from the respective services.

## Clerk (Authentication)

| Variable | Public | Required | Description |
|---|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Yes | Clerk publishable key (starts with `pk_`). From Clerk dashboard → API Keys. |
| `CLERK_SECRET_KEY` | No | Yes | Clerk secret key (starts with `sk_`). Server-only. From Clerk dashboard → API Keys. |
| `CLERK_WEBHOOK_SECRET` | No | Yes | Clerk webhook signing secret (starts with `whsec_`). From Clerk dashboard → Webhooks. |
| `CLERK_JWT_TEMPLATE_NAME` | No | No | Name of the Clerk JWT template for Supabase integration. Defaults to `supabase`. Create this template in Clerk dashboard → API Keys → JWT Templates. |

## Supabase (Database + Storage)

| Variable | Public | Required | Description |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Yes | Supabase project URL (e.g. `https://<ref>.supabase.co`). From Supabase dashboard → Project Settings → API. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Yes | Supabase anon/public key. Safe to expose — restricted by RLS. From Supabase dashboard → Project Settings → API. |
| `SUPABASE_SERVICE_ROLE_KEY` | No | Yes | Supabase service role key. **Server-only. Never expose to browser.** Bypasses RLS. From Supabase dashboard → Project Settings → API. **Rotate immediately if exposed.** |

## Application

| Variable | Public | Required | Description |
|---|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Yes | Yes | The application's public URL (e.g. `http://localhost:3000` for dev, `https://your-domain.com` for prod). |

## Safaricom Daraja M-Pesa (Payments)

| Variable | Public | Required | Description |
|---|---|---|---|---|
| `DARAJA_CONSUMER_KEY` | No | Yes | Daraja API consumer key. From Safaricom Daraja developer portal. |
| `DARAJA_CONSUMER_SECRET` | No | Yes | Daraja API consumer secret. From Safaricom Daraja developer portal. |
| `DARAJA_SHORTCODE` | No | Yes | Paybill or till number shortcode. Use `174379` for sandbox. |
| `DARAJA_PASSKEY` | No | Yes | Lipa Na M-Pesa Online passkey. From Safaricom Daraja developer portal. |
| `DARAJA_ENVIRONMENT` | No | Yes | Either `sandbox` or `production`. |
| `DARAJA_CALLBACK_URL` | No | Yes | URL for Daraja STK push callbacks (e.g. `https://your-domain.com/api/payments/callback`). |
| `DARAJA_CALLBACK_IP_ALLOWLIST` | No | No | Comma-separated list of allowed Safaricom callback IPs. Required in production (`DARAJA_ENVIRONMENT=production`). If unset in production, all M-Pesa callbacks are rejected with 403. |

## Cron Jobs

| Variable | Public | Required | Description |
|---|---|---|---|---|
| `CRON_SECRET` | No | Yes | Shared secret for authenticating Vercel cron job requests. Used as `Authorization: Bearer <CRON_SECRET>`. Generate a random string. |

## Sentry (Error Monitoring)

| Variable | Public | Required | Description |
|---|---|---|---|---|
| `NEXT_PUBLIC_SENTRY_DSN` | Yes | No | Sentry DSN for client-side error reporting. From Sentry dashboard → Project Settings → Client Keys. |

## Security Notes

1. **Never commit `.env` files to git.** The `.gitignore` excludes all `.env*` patterns.
2. **`SUPABASE_SERVICE_ROLE_KEY` bypasses RLS.** Only use server-side via `getSupabaseServiceRole()`.
3. **`CLERK_SECRET_KEY` must never reach the browser.** Only use in server components and API routes.
4. **If any secret is exposed (committed, logged, or leaked), rotate it immediately** in the respective service dashboard.
5. **The `CLERK_JWT_TEMPLATE_NAME` template must exist in Clerk.** Create a JWT template named `supabase` (or set the env var to your template name) with claims mapping `sub` to the user's Clerk ID.