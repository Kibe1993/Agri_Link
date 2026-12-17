import { describe, it, expect } from "vitest";

const SUPABASE_AVAILABLE = Boolean(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL,
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "profile-route.service — resolveProfileRoute",
  () => {
    it("returns owner view mode when session username matches", async () => {
      expect.fail("Not implemented — requires local Supabase with seeded profile");
    });

    it("returns visitor view mode when session username differs", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns visitor view mode when session is null", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("throws AuthorizationError for inactive profile visited by non-owner", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("allows owner to view own inactive profile", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);

describe.skipIf(!SUPABASE_AVAILABLE)(
  "profile-route.service — checkUsernameAvailability",
  () => {
    it("returns available=true when username does not exist", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns available=false with suggestions when username exists", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("returns up to 3 suggestions", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });

    it("suggestions use suffixes -agri, -ke, 1, 2, 3", async () => {
      expect.fail("Not implemented — requires local Supabase");
    });
  },
);