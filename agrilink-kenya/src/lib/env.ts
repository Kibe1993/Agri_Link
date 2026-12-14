import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().min(1),
  CLERK_SECRET_KEY: z.string().min(1),
  CLERK_WEBHOOK_SECRET: z.string().min(1),
  CLERK_JWT_TEMPLATE_NAME: z.string().optional().default("supabase"),

  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

  NEXT_PUBLIC_APP_URL: z.string().url(),

  DARAJA_CONSUMER_KEY: z.string().min(1),
  DARAJA_CONSUMER_SECRET: z.string().min(1),
  DARAJA_SHORTCODE: z.string().min(1),
  DARAJA_PASSKEY: z.string().min(1),
  DARAJA_ENVIRONMENT: z.enum(["sandbox", "production"]),
  DARAJA_CALLBACK_URL: z.string().url(),
  DARAJA_CALLBACK_IP_ALLOWLIST: z.string().optional(),

  CRON_SECRET: z.string().min(1),

  RESEND_API_KEY: z.string().optional(),

  NEXT_PUBLIC_SENTRY_DSN: z.string().optional().default(""),

  NEXT_PUBLIC_SW_CACHE_VERSION: z.string().optional().default("dev"),

  NL_SEARCH_CONFIDENCE_THRESHOLD: z.coerce.number().min(0).max(1).optional().default(0.5),
  NL_SEARCH_MAX_PHRASE_LENGTH: z.coerce.number().int().positive().optional().default(500),

  RECOMMENDATION_CANDIDATE_LIMIT: z.coerce.number().int().positive().max(500).optional().default(200),

  BEHAVIOURAL_EVENT_RETENTION_DAYS: z.coerce.number().int().positive().optional().default(180),
  BEHAVIOURAL_DECAY_HALF_LIFE_DAYS: z.coerce.number().int().positive().optional().default(30),

  SAVED_SEARCH_MAX_PER_BUYER: z.coerce.number().int().positive().optional().default(50),

  DISCOVERY_FEED_FRESHNESS_DAYS: z.coerce.number().int().positive().optional().default(30),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}

export const isProduction = process.env.DARAJA_ENVIRONMENT === "production";
export const isSandbox = process.env.DARAJA_ENVIRONMENT === "sandbox";