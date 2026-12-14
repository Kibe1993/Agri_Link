export type UploadUrlResponse = {
  uploadUrl: string;
  storagePath: string;
  token: string | null;
};

export type FileValidationResult = {
  valid: boolean;
  errors: string[];
};

export const ALLOWED_CONTENT_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const MIN_DIMENSION = 400;
export const MAX_DIMENSION = 4096;
export const LISTING_IMAGES_BUCKET = "listing-images";