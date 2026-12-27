import { z } from "zod";

const envSchema = z.object({
  EXPO_PUBLIC_AGRILINK_API_URL: z
    .string()
    .url("EXPO_PUBLIC_AGRILINK_API_URL must be a valid URL"),
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: z
    .string()
    .min(1, "EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is required"),
  EXPO_PUBLIC_SUPABASE_URL: z
    .string()
    .url("EXPO_PUBLIC_SUPABASE_URL must be a valid URL"),
  EXPO_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, "EXPO_PUBLIC_SUPABASE_ANON_KEY is required"),
  EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME: z
    .string()
    .min(1, "EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME is required"),
  EXPO_PUBLIC_ADMIN_URL: z.string().url().optional(),
  EXPO_PUBLIC_SENTRY_DSN: z.string().url().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse({
    EXPO_PUBLIC_AGRILINK_API_URL: process.env.EXPO_PUBLIC_AGRILINK_API_URL,
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY:
      process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME:
      process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME,
    EXPO_PUBLIC_ADMIN_URL: process.env.EXPO_PUBLIC_ADMIN_URL,
    EXPO_PUBLIC_SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
  });

  if (!parsed.success) {
    const missing = parsed.error.issues
      .map((issue) => `  - ${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(
      `[env] Missing or invalid environment variables:\n${missing}\n\n` +
        "Check mobile/.env.example for required variables.",
    );
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}