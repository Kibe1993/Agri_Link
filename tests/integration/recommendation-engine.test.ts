import { describe, it } from "vitest";

describe("recommendation engine integration", () => {
  it.skip("recommend with category hard constraint → only matching category in results", () => {
    /* skipped: requires local Supabase + seeded listings + recommendation RPC — see R6 */
  });

  it.skip("recommend with price range → only in-range listings", () => {
    /* skipped: requires local Supabase + seeded listings + recommendation RPC — see R6 */
  });

  it.skip("recommend with geo radius → only within-distance listings", () => {
    /* skipped: requires local Supabase + seeded listings + recommendation RPC — see R6 */
  });

  it.skip("recommend with attribute hard constraint → only matching attributes", () => {
    /* skipped: requires local Supabase + seeded listings + recommendation RPC — see R6 */
  });

  it.skip("negative feedback excludes listing from future recommendations", () => {
    /* skipped: requires local Supabase + seeded listings + recommendation RPC — see R6 */
  });

  it.skip("weight change affects ranking (after cache TTL)", () => {
    /* skipped: requires local Supabase + seeded listings + recommendation RPC — see R6 */
  });

  it.skip("no candidates after hard constraints → empty result with clear empty state", () => {
    /* skipped: requires local Supabase + seeded listings + recommendation RPC — see R6 */
  });
});