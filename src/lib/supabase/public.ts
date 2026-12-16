import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { Database } from "@/types/database.types";
import { logWarning } from "@/lib/logger";

/**
 * Public anonymous SSR Supabase client.
 *
 * Uses the anon key with cookie-based session management. RLS-enforced.
 * Use for public/reference reads (active listings, categories, counties,
 * seller public profiles) where the `anon` role is granted access by RLS.
 *
 * Never use for user-scoped writes — those require {@link getSupabaseAuthenticated}.
 * Never use for privileged system operations — those require {@link getSupabaseServiceRole}.
 *
 * @throws {Error} when `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`
 *   is absent from the runtime environment. Use {@link getSupabasePublicSafe} on
 *   render paths that must degrade gracefully (e.g. the homepage) when the preview
 *   process does not load `.env`.
 */
export async function getSupabasePublic(): Promise<SupabaseClient<Database, "public">> {
  const cookieStore = await cookies();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY");
  }
  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component — safe to ignore in Route Handlers.
        }
      },
    },
  });
}

/**
 * Non-throwing variant of {@link getSupabasePublic} for render paths that must
 * degrade gracefully when the public Supabase environment variables are not
 * available to the current process (e.g. Next.js preview/server-render that
 * does not load `.env`).
 *
 * Reads `process.env.NEXT_PUBLIC_SUPABASE_URL` and
 * `process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY` directly — it does NOT call
 * {@link getEnv} and therefore never couples to server-only secrets.
 *
 * - If either variable is absent, logs a structured warning and resolves `null`.
 * - If both are present, delegates to {@link getSupabasePublic} and resolves
 *   the client.
 *
 * Callers must gate every Supabase query on a non-null result and render an
 * honest empty state when the client is unavailable. Never use this for
 * user-scoped writes or privileged operations.
 */
export async function getSupabasePublicSafe(): Promise<SupabaseClient<Database, "public"> | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    logWarning("supabase.public.unavailable", {
      reason: "missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY",
      hasUrl: Boolean(url),
      hasAnonKey: Boolean(anonKey),
    });
    return null;
  }
  return getSupabasePublic();
}