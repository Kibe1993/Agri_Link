import { describe, it, expect } from "vitest";
import { verifyMimeType } from "@/services/media-mime.service";
import type { ConfirmResult, MediaType, EntityRef, FileMetadata, UploadUrlResponse, ThumbnailOptions } from "@/types/media.types";
import type { StorageAdapter } from "@/lib/storage/storage-adapter.types";

const mockAdapter: StorageAdapter = {
  providerId: "cloudinary",
  issueUploadUrl: async (_entity: EntityRef, _file: FileMetadata): Promise<UploadUrlResponse> => {
    throw new Error("not used in tests");
  },
  confirmUpload: async (_storagePath: string): Promise<ConfirmResult> => {
    throw new Error("not used in tests — confirmResult is passed directly");
  },
  deleteAsset: async (_storagePath: string): Promise<void> => {},
  getPublicUrl: (storagePath: string): string => `https://res.cloudinary.com/test/image/upload/${storagePath}`,
  getThumbnailUrl: (storagePath: string, _options: ThumbnailOptions): string =>
    `https://res.cloudinary.com/test/image/upload/c_fill,w_400,h_400/${storagePath}`,
};

function makeConfirm(contentType: string, overrides: Partial<ConfirmResult> = {}): ConfirmResult {
  return {
    verified: true,
    format: "",
    bytes: 1024,
    width: null,
    height: null,
    duration: null,
    contentType,
    ...overrides,
  };
}

describe("verifyMimeType — valid uploads", () => {
  it("verifies JPEG image with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.jpg",
      "image" as MediaType,
      "image/jpeg",
      makeConfirm("image/jpeg"),
    );
    expect(result.verified).toBe(true);
    expect(result.reportedMimeType).toBe("image/jpeg");
  });

  it("verifies PNG image with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.png",
      "image" as MediaType,
      "image/png",
      makeConfirm("image/png"),
    );
    expect(result.verified).toBe(true);
    expect(result.reportedMimeType).toBe("image/png");
  });

  it("verifies WebP image with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.webp",
      "image" as MediaType,
      "image/webp",
      makeConfirm("image/webp"),
    );
    expect(result.verified).toBe(true);
    expect(result.reportedMimeType).toBe("image/webp");
  });

  it("verifies MP4 video with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.mp4",
      "video" as MediaType,
      "video/mp4",
      makeConfirm("video/mp4", { duration: 30 }),
    );
    expect(result.verified).toBe(true);
    expect(result.reportedMimeType).toBe("video/mp4");
  });

  it("verifies WebM video with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.webm",
      "video" as MediaType,
      "video/webm",
      makeConfirm("video/webm", { duration: 15 }),
    );
    expect(result.verified).toBe(true);
    expect(result.reportedMimeType).toBe("video/webm");
  });

  it("verifies PDF document with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.pdf",
      "document" as MediaType,
      "application/pdf",
      makeConfirm("application/pdf"),
    );
    expect(result.verified).toBe(true);
    expect(result.reportedMimeType).toBe("application/pdf");
  });

  it("verifies DOCX document with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.docx",
      "document" as MediaType,
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      makeConfirm("application/vnd.openxmlformats-officedocument.wordprocessingml.document"),
    );
    expect(result.verified).toBe(true);
  });

  it("verifies XLSX document with matching declared and reported MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.xlsx",
      "document" as MediaType,
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      makeConfirm("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"),
    );
    expect(result.verified).toBe(true);
  });
});

describe("verifyMimeType — rejects genuine mismatches", () => {
  it("rejects when declared MIME is image/jpeg but provider reports video/mp4", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.jpg",
      "image" as MediaType,
      "image/jpeg",
      makeConfirm("video/mp4"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("not allowed for media type");
  });

  it("rejects when declared MIME is application/octet-stream but provider reports image/jpeg", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.jpg",
      "image" as MediaType,
      "application/octet-stream",
      makeConfirm("image/jpeg"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("Declared MIME");
    expect(result.reason).toContain("does not match provider-reported");
  });

  it("rejects when declared MIME is image/png but provider reports image/jpeg", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.png",
      "image" as MediaType,
      "image/png",
      makeConfirm("image/jpeg"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("does not match provider-reported");
  });

  it("rejects disguised executable with .jpg extension but application/x-msdownload content type", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/malware.jpg",
      "image" as MediaType,
      "image/jpeg",
      makeConfirm("application/x-msdownload"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("not allowed for media type");
  });

  it("rejects when media type is image but provider reports application/pdf", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.jpg",
      "image" as MediaType,
      "image/jpeg",
      makeConfirm("application/pdf"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("not allowed for media type");
  });

  it("rejects when file extension is .exe for image media type", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.exe",
      "image" as MediaType,
      "image/jpeg",
      makeConfirm("image/jpeg"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("File extension");
    expect(result.reason).toContain("not allowed");
  });

  it("rejects when file extension is .bat for video media type", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.bat",
      "video" as MediaType,
      "video/mp4",
      makeConfirm("video/mp4"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("File extension");
  });

  it("rejects when declared MIME is text/html (not in allowed list for any media type)", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.html",
      "document" as MediaType,
      "text/html",
      makeConfirm("text/html"),
    );
    expect(result.verified).toBe(false);
    expect(result.reason).toContain("not allowed for media type");
  });
});

describe("verifyMimeType — case insensitivity", () => {
  it("handles uppercase declared MIME with lowercase provider content type", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.jpg",
      "image" as MediaType,
      "IMAGE/JPEG",
      makeConfirm("image/jpeg"),
    );
    expect(result.verified).toBe(true);
  });

  it("handles uppercase provider content type with lowercase declared MIME", async () => {
    const result = await verifyMimeType(
      mockAdapter,
      "listing/abc/test.png",
      "image" as MediaType,
      "image/png",
      makeConfirm("IMAGE/PNG"),
    );
    expect(result.verified).toBe(true);
  });
});