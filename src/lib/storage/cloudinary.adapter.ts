import { createHmac, randomUUID } from "node:crypto";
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

function extFromFilename(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot >= 0 ? filename.slice(dot + 1).toLowerCase() : "";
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
    const publicId = `${uuid}.${ext}`;
    const storagePath = `${folder}/${publicId}`;
    const resourceType = RESOURCE_TYPE_MAP[file.mediaType];

    const timestamp = Math.floor(Date.now() / 1000);

    const signature = createHmac("sha1", this.config.apiSecret)
      .update(`folder=${folder}&public_id=${publicId}&timestamp=${timestamp}&upload_preset=${this.config.uploadPreset}`)
      .digest("hex");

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
      uploadPreset: this.config.uploadPreset,
    };
  }

  async confirmUpload(storagePath: string): Promise<ConfirmResult> {
    const resourceType = storagePath.startsWith("document/") ? "raw" : storagePath.startsWith("video/") ? "video" : "image";
    const url = `https://api.cloudinary.com/v1_1/${this.config.cloudName}/resources/${resourceType}/${encodeURIComponent(storagePath)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Basic ${Buffer.from(`${this.config.apiKey}:${this.config.apiSecret}`).toString("base64")}`,
      },
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new MediaProviderErrorClass(`Asset not found at provider: ${storagePath}`, 502);
      }
      const body = await response.text().catch(() => "");
      throw new MediaProviderErrorClass(redact(`Cloudinary confirm failed (${response.status}): ${body.slice(0, 200)}`), 502);
    }

    const data = (await response.json()) as {
      format?: string;
      bytes?: number;
      width?: number;
      height?: number;
      duration?: number;
      content_type?: string;
      resource_type?: string;
    };

    return {
      verified: true,
      format: data.format ?? "",
      bytes: data.bytes ?? 0,
      width: data.width ?? null,
      height: data.height ?? null,
      duration: data.duration != null ? Math.round(data.duration) : null,
      contentType: data.content_type ?? (resourceType === "image" ? "image/jpeg" : resourceType === "video" ? "video/mp4" : "application/octet-stream"),
    };
  }

  async deleteAsset(storagePath: string): Promise<void> {
    const resourceType = storagePath.startsWith("document/") ? "raw" : storagePath.startsWith("video/") ? "video" : "image";
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = createHmac("sha1", this.config.apiSecret)
      .update(`public_id=${storagePath}&timestamp=${timestamp}`)
      .digest("hex");

    const url = `https://api.cloudinary.com/v1_1/${this.config.cloudName}/${resourceType}/destroy`;
    const body = new URLSearchParams({
      public_id: storagePath,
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

  getPublicUrl(storagePath: string): string {
    const resourceType = storagePath.startsWith("document/") ? "raw" : storagePath.startsWith("video/") ? "video" : "image";
    const ext = extFromFilename(storagePath);
    return `https://res.cloudinary.com/${this.config.cloudName}/${resourceType}/upload/${storagePath}${ext ? "" : ""}`;
  }

  getThumbnailUrl(storagePath: string, options: ThumbnailOptions): string {
    const resourceType = storagePath.startsWith("document/") ? "raw" : storagePath.startsWith("video/") ? "video" : "image";
    if (resourceType === "raw") {
      return this.getPublicUrl(storagePath);
    }
    const quality = options.quality ?? 80;
    return `https://res.cloudinary.com/${this.config.cloudName}/${resourceType}/upload/c_fill,w_${options.width},h_${options.height},q_${quality}/${storagePath}`;
  }
}