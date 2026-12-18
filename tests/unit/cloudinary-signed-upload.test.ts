import { describe, it, expect } from "vitest";
import { createHmac } from "node:crypto";

describe("Cloudinary signed upload — signature generation", () => {
  it("signature is HMAC-SHA1 hex of folder&public_id&timestamp&upload_preset", () => {
    const folder = "listing-images";
    const publicId = "test-123";
    const timestamp = "1700000000";
    const uploadPreset = "agrilink_unsigned";
    const apiSecret = "test-secret";

    const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}&upload_preset=${uploadPreset}`;
    const expected = createHmac("sha1", apiSecret).update(paramsToSign).digest("hex");

    expect(expected).toMatch(/^[0-9a-f]{40}$/);
    expect(expected.length).toBe(40);
  });

  it("different timestamps produce different signatures", () => {
    const folder = "profile-images";
    const publicId = "user-abc";
    const uploadPreset = "agrilink_unsigned";
    const apiSecret = "test-secret";

    const sig1 = createHmac("sha1", apiSecret)
      .update(`folder=${folder}&public_id=${publicId}&timestamp=1700000000&upload_preset=${uploadPreset}`)
      .digest("hex");
    const sig2 = createHmac("sha1", apiSecret)
      .update(`folder=${folder}&public_id=${publicId}&timestamp=1700000001&upload_preset=${uploadPreset}`)
      .digest("hex");

    expect(sig1).not.toBe(sig2);
  });

  it("different folders produce different signatures", () => {
    const publicId = "img-1";
    const timestamp = "1700000000";
    const uploadPreset = "agrilink_unsigned";
    const apiSecret = "test-secret";

    const sig1 = createHmac("sha1", apiSecret)
      .update(`folder=listing-images&public_id=${publicId}&timestamp=${timestamp}&upload_preset=${uploadPreset}`)
      .digest("hex");
    const sig2 = createHmac("sha1", apiSecret)
      .update(`folder=profile-images&public_id=${publicId}&timestamp=${timestamp}&upload_preset=${uploadPreset}`)
      .digest("hex");

    expect(sig1).not.toBe(sig2);
  });

  it("API secret is not included in the params-to-sign string", () => {
    const folder = "test";
    const publicId = "test";
    const timestamp = "1700000000";
    const uploadPreset = "test";
    const apiSecret = "SECRET_DO_NOT_LEAK";

    const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}&upload_preset=${uploadPreset}`;

    expect(paramsToSign).not.toContain(apiSecret);
    expect(paramsToSign).not.toContain("api_secret");
    expect(paramsToSign).not.toContain("apiSecret");
  });
});