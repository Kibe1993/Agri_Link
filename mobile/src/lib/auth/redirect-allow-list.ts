/**
 * Post-auth redirect URL validation.
 *
 * Mirrors the web implementation at
 * `src/app/(auth)/sign-in/[[...sign-in]]/page.tsx` but uses mobile route
 * groups as the allow-list. A signed-in user is only ever redirected to a
 * path whose prefix is listed here; anything else falls back to `/(tabs)`.
 *
 * Pure module — no side effects, no module-level mutable state.
 */

/** Mobile route prefixes that may be a post-auth redirect target. */
export const ALLOWED_REDIRECT_PREFIXES = [
  "/(tabs)",
  "/onboarding",
  "/create",
  "/profile",
  "/listings",
  "/listing",
  "/category",
  "/search",
] as const;

/** Default destination when no/invalid redirect URL is supplied. */
const DEFAULT_REDIRECT = "/(tabs)";

/**
 * Validate a raw redirect URL and return a safe internal path.
 *
 * Rejects: empty/missing, non-`/`-prefixed (external), `//` and `://`
 * (protocol-relative / open-redirect vectors), and any internal path whose
 * prefix is not in {@link ALLOWED_REDIRECT_PREFIXES}.
 */
export function validateRedirectUrl(raw: string | undefined | null): string {
  if (!raw) return DEFAULT_REDIRECT;

  try {
    const decoded = decodeURIComponent(raw);

    if (!decoded.startsWith("/")) return DEFAULT_REDIRECT;
    if (decoded.includes("//")) return DEFAULT_REDIRECT;
    if (decoded.includes("://")) return DEFAULT_REDIRECT;

    if (!ALLOWED_REDIRECT_PREFIXES.some((prefix) => decoded.startsWith(prefix))) {
      return DEFAULT_REDIRECT;
    }

    return decoded;
  } catch {
    return DEFAULT_REDIRECT;
  }
}