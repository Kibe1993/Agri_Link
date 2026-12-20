import { describe, it, expect } from "vitest";
import { CloudinaryStorageAdapter } from "@/lib/storage/cloudinary.adapter";

const adapter = new CloudinaryStorageAdapter({
  cloudName: "test-cloud",
  apiKey: "x",
  apiSecret: "x",
  uploadPreset: "x",
});

describe("CloudinaryStorageAdapter URL resolution with resourceType override", () => {
  it("getPublicUrl with video override produces /video/upload/ segment", () => {
    const url = adapter.getPublicUrl("listing/abc/uuid.mp4", "video");
    expect(url).toContain("/video/upload/");
    expect(url).toContain("listing/abc/uuid.mp4");
  });

  it("getPublicUrl with image override produces /image/upload/ segment", () => {
    const url = adapter.getPublicUrl("listing/abc/uuid.mp4", "image");
    expect(url).toContain("/image/upload/");
  });

  it("getPublicUrl with raw override produces /raw/upload/ segment", () => {
    const url = adapter.getPublicUrl("listing/abc/uuid.pdf", "raw");
    expect(url).toContain("/raw/upload/");
  });

  it("getPublicUrl without override falls back to extension inference (backward compat)", () => {
    const url = adapter.getPublicUrl("listing/abc/uuid.mp4");
    expect(url).toContain("/video/upload/");
  });

  it("getPublicUrl without override infers image for .jpg", () => {
    const url = adapter.getPublicUrl("listing/abc/uuid.jpg");
    expect(url).toContain("/image/upload/");
  });

  it("getThumbnailUrl with video override produces /video/upload/ with transform", () => {
    const url = adapter.getThumbnailUrl(
      "listing/abc/uuid.mp4",
      { width: 400, height: 400 },
      "video",
    );
    expect(url).toContain("/video/upload/");
    expect(url).toContain("c_fill,w_400,h_400");
  });

  it("getThumbnailUrl with raw override returns the public URL (no transform)", () => {
    const url = adapter.getThumbnailUrl(
      "listing/abc/uuid.pdf",
      { width: 400, height: 400 },
      "raw",
    );
    expect(url).toContain("/raw/upload/");
    expect(url).not.toContain("c_fill");
  });

  it("getThumbnailUrl without override infers from extension (backward compat)", () => {
    const url = adapter.getThumbnailUrl("listing/abc/uuid.mp4", {
      width: 200,
      height: 200,
    });
    expect(url).toContain("/video/upload/");
  });
});