import { randomUUID } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import type {
  EntityRef,
  FileMetadata,
  UploadUrlResponse,
  ConfirmResult,
  ThumbnailOptions,

} from "@/types/media.types";
import { MediaProviderError as MediaProviderErrorClass } from "@/types/media.types";
import type { StorageAdapter } from "./storage-adapter.types";

type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  uploadPreset: string;
};

const RESOURCE_TYPE_MAP: Record<string, "image" | "video" | "raw"> = {
  image: "image",
  video: "video",
  document: "raw",
};

const EXT_TO_RESOURCE_TYPE: Record<string, "image" | "video" | "raw"> = {
  jpg: "image",
  jpeg: "image",
  png: "image",
  gif: "image",
  webp: "image",
  bmp: "image",
  svg: "image",
  mp4: "video",
  webm: "video",
  mov: "video",
  avi: "video",
  mkv: "video",
  pdf: "raw",
  doc: "raw",
  docx: "raw",
  xls: "raw",
  xlsx: "raw",
  txt: "raw",
  csv: "raw",
};

function extFromFilename(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot + 1).toLowerCase() : "";
}

function resourceTypeFromPath(storagePath: string): "image" | "video" | "raw" {
  const ext = extFromFilename(storagePath);
  return EXT_TO_RESOURCE_TYPE[ext] ?? "image";
}

function stripExtension(path: string): string {
  const dot = path.lastIndexOf(".");
  const slash = path.lastIndexOf("/");
  if (dot > slash && dot >= 0) return path.slice(0, dot);
  return path;
}

function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "object" && error !== null) {
    const e = error as { message?: unknown; error?: unknown };
    if (typeof e.message === "string") return e.message;
    if (typeof e.error === "string") return e.error;
  }
  return String(error);
}

function extractErrorStatus(error: unknown): number {
  if (typeof error === "object" && error !== null) {
    const e = error as { http_status?: unknown };
    if (typeof e.http_status === "number") return e.http_status;
  }
  if (error instanceof Error && "http_status" in error) {
    return (error as { http_status: number }).http_status;
  }
  return 0;
}

function redact(message: string): string {
  return message.replace(/api_secret=[^&\s]+/gi, "api_secret=[REDACTED]");
}

export class CloudinaryStorageAdapter implements StorageAdapter {
  readonly providerId = "cloudinary";
  private readonly config: CloudinaryConfig;

  constructor(config: CloudinaryConfig) {
    this.config = config;
  }

  async issueUploadUrl(entity: EntityRef, file: FileMetadata): Promise<UploadUrlResponse> {
    const ext = extFromFilename(file.filename) || "bin";
    const uuid = randomUUID();
    const folder = `${entity.entityType}/${entity.entityId}`;
    const publicId = uuid;
    const storagePath = `${folder}/${uuid}.${ext}`;
    const resourceType = RESOURCE_TYPE_MAP[file.mediaType];

    const timestamp = Math.floor(Date.now() / 1000);

    const signature = cloudinary.utils.api_sign_request(
      { folder, public_id: publicId, timestamp },
      this.config.apiSecret,
    );

    const uploadUrl = `https://api.cloudinary.com/v1_1/${this.config.cloudName}/${resourceType}/upload`;

    return {
      uploadUrl,
      storagePath,
      uploadMethod: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      providerPublicId: storagePath,
      expiresAt: new Date(timestamp * 1000 + 10 * 60 * 1000).toISOString(),
      signature,
      timestamp,
      apiKey: this.config.apiKey,
      folder,
      publicId,
    };
  }

  async confirmUpload(storagePath: string): Promise<ConfirmResult> {
    const resourceType = resourceTypeFromPath(storagePath);
    console.info("[cloudinary-confirm] Verifying upload with Cloudinary", {
      storagePath,
      resourceType,
      cloudName: this.config.cloudName,
    });

    try {
      cloudinary.config({
        cloud_name: this.config.cloudName,
        api_key: this.config.apiKey,
        api_secret: this.config.apiSecret,
        secure: true,
      });

      const cloudinaryPublicId = stripExtension(storagePath);
      const result = await cloudinary.api.resource(cloudinaryPublicId, {
        resource_type: resourceType,
      });

      console.info("[cloudinary-confirm] Asset verified", {
        storagePath,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
      });

      return {
        verified: true,
        format: result.format ?? "",
        bytes: result.bytes ?? 0,
        width: result.width ?? null,
        height: result.height ?? null,
        duration: result.duration != null ? Math.round(result.duration) : null,
        contentType: result.content_type ?? (resourceType === "image" ? "image/jpeg" : resourceType === "video" ? "video/mp4" : "application/octet-stream"),
      };
    } catch (error) {
      const status = extractErrorStatus(error);
      const message = extractErrorMessage(error);
      console.error("[cloudinary-confirm] Failed to verify asset", {
        storagePath,
        resourceType,
        status,
        error: message,
      });
      throw new MediaProviderErrorClass(
        redact(`Cloudinary confirm failed: ${message}`),
        502,
      );
    }
  }

  async deleteAsset(storagePath: string): Promise<void> {
    const resourceType = resourceTypeFromPath(storagePath);
    const cloudinaryPublicId = stripExtension(storagePath);
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = cloudinary.utils.api_sign_request(
      { public_id: cloudinaryPublicId, timestamp },
      this.config.apiSecret,
    );

    const url = `https://api.cloudinary.com/v1_1/${this.config.cloudName}/${resourceType}/destroy`;
    const body = new URLSearchParams({
      public_id: cloudinaryPublicId,
      timestamp: String(timestamp),
      signature,
      api_key: this.config.apiKey,
    });

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!response.ok && response.status !== 404) {
      const text = await response.text().catch(() => "");
      throw new MediaProviderErrorClass(redact(`Cloudinary delete failed (${response.status}): ${text.slice(0, 200)}`), 502);
    }
  }

  getPublicUrl(storagePath: string, resourceType?: "image" | "video" | "raw"): string {
    const resolved = resourceType ?? resourceTypeFromPath(storagePath);
    return `https://res.cloudinary.com/${this.config.cloudName}/${resolved}/upload/${storagePath}`;
  }

  getThumbnailUrl(
    storagePath: string,
    options: ThumbnailOptions,
    resourceType?: "image" | "video" | "raw",
  ): string {
    const resolved = resourceType ?? resourceTypeFromPath(storagePath);
    if (resolved === "raw") {
      return this.getPublicUrl(storagePath);
    }
    const quality = options.quality ?? 80;
    if (resolved === "video") {
      const imagePath = storagePath.replace(/\.\w+$/, ".jpg");
      return `https://res.cloudinary.com/${this.config.cloudName}/video/upload/so_0,c_fill,w_${options.width},h_${options.height},q_${quality}/${imagePath}`;
    }
    return `https://res.cloudinary.com/${this.config.cloudName}/${resolved}/upload/c_fill,w_${options.width},h_${options.height},q_${quality}/${storagePath}`;
  }
}