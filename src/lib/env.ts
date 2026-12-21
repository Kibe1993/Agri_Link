import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().optional().default(""),
  CLERK_SECRET_KEY: z.string().optional().default(""),
  CLERK_WEBHOOK_SECRET: z.string().optional().default(""),
  CLERK_JWT_TEMPLATE_NAME: z.string().optional().default("supabase"),

  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional().default("http://localhost:54321"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),

  NEXT_PUBLIC_APP_URL: z.string().url().optional().default("http://localhost:3000"),

  DARAJA_CONSUMER_KEY: z.string().optional().default(""),
  DARAJA_CONSUMER_SECRET: z.string().optional().default(""),
  DARAJA_SHORTCODE: z.string().optional().default(""),
  DARAJA_PASSKEY: z.string().optional().default(""),
  DARAJA_ENVIRONMENT: z.enum(["sandbox", "production"]).optional().default("sandbox"),
  DARAJA_CALLBACK_URL: z.string().url().optional().default("http://localhost:3000/api/payments/mpesa/callback"),
  DARAJA_CALLBACK_IP_ALLOWLIST: z.string().optional(),
  DARAJA_SECURITY_CREDENTIAL: z.string().optional(),
  DARAJA_INITIATOR_NAME: z.string().optional(),

  CRON_SECRET: z.string().optional().default(""),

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

  MEDIA_STORAGE_PROVIDER: z.enum(["cloudinary", "r2"]).default("cloudinary"),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_UPLOAD_PRESET: z.string().optional(),

  MEDIA_MAX_IMAGE_MB: z.coerce.number().int().positive().optional().default(5),
  MEDIA_MAX_VIDEO_MB: z.coerce.number().int().positive().optional().default(50),
  MEDIA_MAX_DOC_MB: z.coerce.number().int().positive().optional().default(10),
  MEDIA_MAX_IMAGES: z.coerce.number().int().positive().optional().default(10),
  MEDIA_MAX_VIDEOS: z.coerce.number().int().positive().optional().default(3),
  MEDIA_MAX_DOCS: z.coerce.number().int().positive().optional().default(5),
  MEDIA_MAX_TOTAL: z.coerce.number().int().positive().optional().default(15),
  MEDIA_VIDEO_MAX_DURATION_SECONDS: z.coerce.number().int().positive().optional().default(60),

  INTERACTIVITY_MAX_COMMENT_LENGTH: z.coerce.number().int().min(100).max(5000).optional().default(1000),
  INTERACTIVITY_MAX_THREAD_DEPTH: z.coerce.number().int().min(1).max(100).optional().default(50),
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