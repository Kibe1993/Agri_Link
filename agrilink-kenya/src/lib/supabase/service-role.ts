import { createClient as createServiceClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

/**
 * Service-role Supabase client (server-only).
 *
 * Uses `SUPABASE_SERVICE_ROLE_KEY` which bypasses RLS entirely. Use only for
 * trusted system operations: webhooks, cron jobs, callback fulfilment, audit
 * logging, moderation decisions, admin operations, and server-controlled
 * status-history inserts.
 *
 * **Never import this into client code.** Always enforce authenticated session,
 * verified role, explicit ownership, and input validation at the service
 * boundary before using this client for privileged operations.
 */
export async function getSupabaseServiceRole(): Promise<SupabaseClient<Database>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing Supabase service role credentials");
  }
  return createServiceClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}