import { timingSafeEqual } from "crypto";

/**
 * L-11 fix: Timing-safe cron authorization.
 * Replaces plain `===` comparisons that are vulnerable to timing side-channels.
 */
export function verifyCronAuth(authHeader: string | null, cronSecret: string | undefined): boolean {
  if (!cronSecret || !authHeader) return false;
  const expected = `Bearer ${cronSecret}`;
  const a = Buffer.from(authHeader);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}