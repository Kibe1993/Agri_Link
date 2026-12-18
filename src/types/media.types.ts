export const ENTITY_TYPES = ["listing", "service_offering", "institutional_offering"] as const;
export type EntityType = (typeof ENTITY_TYPES)[number];

export const MEDIA_TYPES = ["image", "video", "document"] as const;
export type MediaType = (typeof MEDIA_TYPES)[number];

export type EntityRef = {
  entityType: EntityType;
  entityId: string;
};

export type FileMetadata = {
  filename: string;
  mimeType: string;
  sizeBytes: number;
  mediaType: MediaType;
  durationSeconds?: number;
  width?: number;
  height?: number;
};

export type MediaAsset = {
  id: string;
  entityType: EntityType;
  entityId: string;
  mediaType: MediaType;
  mimeType: string;
  storageProvider: string;
  storagePath: string;
  providerPublicId: string;
  publicUrl: string;
  thumbnailUrl: string | null;
  displayOrder: number;
  isPrimary: boolean;
  originalFilename: string;
  sizeBytes: number;
  durationSeconds: number | null;
  width: number | null;
  height: number | null;
  createdAt: string;
};

export type UploadUrlResponse = {
  uploadUrl: string;
  storagePath: string;
  uploadMethod: "POST" | "PUT";
  headers: Record<string, string>;
  providerPublicId: string;
  expiresAt: string;
  signature?: string;
  timestamp?: number;
  apiKey?: string;
  folder?: string;
  publicId?: string;
  uploadPreset?: string;
};

export type ConfirmResult = {
  verified: boolean;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
  duration: number | null;
  contentType: string;
};

export type ThumbnailOptions = {
  width: number;
  height: number;
  quality?: number;
};

export type MediaUploadProgress = {
  loaded: number;
  total: number;
  percent: number;
};

export const ALLOWED_MIME_TYPES: Record<MediaType, readonly string[]> = {
  image: ["image/jpeg", "image/png", "image/webp"],
  video: ["video/mp4", "video/webm"],
  document: ["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
} as const;

export const ALLOWED_EXTENSIONS: Record<MediaType, readonly string[]> = {
  image: [".jpg", ".jpeg", ".png", ".webp"],
  video: [".mp4", ".webm"],
  document: [".pdf", ".doc", ".docx", ".xlsx"],
} as const;

export const SIZE_LIMITS: Record<MediaType, number> = {
  image: 5 * 1024 * 1024,
  video: 50 * 1024 * 1024,
  document: 10 * 1024 * 1024,
} as const;

export const COUNT_LIMITS: Record<MediaType, number> = {
  image: 4,
  video: 1,
  document: 5,
} as const;

export const COUNT_LIMIT_TOTAL = 10 as const;
export const VIDEO_MAX_DURATION_SECONDS = 60 as const;
export const IMAGE_MIN_DIMENSION = 400 as const;
export const IMAGE_MAX_DIMENSION = 4096 as const;

export class MediaProviderError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode = 502) {
    super(message);
    this.name = "MediaProviderError";
    this.statusCode = statusCode;
  }
}

export class MediaValidationError extends Error {
  readonly statusCode: number;
  constructor(message: string) {
    super(message);
    this.name = "MediaValidationError";
    this.statusCode = 422;
  }
}

export class StorageConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageConfigError";
  }
}