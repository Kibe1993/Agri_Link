import { getEnv } from "@/lib/env";
import type { StorageAdapter } from "./storage-adapter.types";
import { CloudinaryStorageAdapter } from "./cloudinary.adapter";
import { StorageConfigError } from "@/types/media.types";

let cachedAdapter: StorageAdapter | null = null;

/**
 * Returns the singleton StorageAdapter selected by the MEDIA_STORAGE_PROVIDER env var.
 * This is the SOLE entry point that chooses the provider — all other code depends
 * on the StorageAdapter interface, never on a concrete implementation.
 *
 * To switch providers: implement a new adapter, wire it here, and set
 * MEDIA_STORAGE_PROVIDER to the new value. No other file needs to change.
 */
export function getStorageAdapter(): StorageAdapter {
  if (cachedAdapter) return cachedAdapter;

  const env = getEnv();
  const provider = env.MEDIA_STORAGE_PROVIDER;

  if (provider === "cloudinary") {
    const cloudName = env.CLOUDINARY_CLOUD_NAME;
    const apiKey = env.CLOUDINARY_API_KEY;
    const apiSecret = env.CLOUDINARY_API_SECRET;
    const uploadPreset = env.CLOUDINARY_UPLOAD_PRESET;

    const missing: string[] = [];
    if (!cloudName) missing.push("CLOUDINARY_CLOUD_NAME");
    if (!apiKey) missing.push("CLOUDINARY_API_KEY");
    if (!apiSecret) missing.push("CLOUDINARY_API_SECRET");
    if (!uploadPreset) missing.push("CLOUDINARY_UPLOAD_PRESET");
    if (missing.length > 0) {
      throw new StorageConfigError(
        `MEDIA_STORAGE_PROVIDER=cloudinary requires: ${missing.join(", ")}`,
      );
    }

    cachedAdapter = new CloudinaryStorageAdapter({
      cloudName: cloudName!,
      apiKey: apiKey!,
      apiSecret: apiSecret!,
      uploadPreset: uploadPreset!,
    });
    return cachedAdapter;
  }

  // TODO: when r2.adapter.ts is implemented, wire it here:
  // if (provider === "r2") { cachedAdapter = new R2StorageAdapter({...}); return cachedAdapter; }

  throw new StorageConfigError(`Unknown MEDIA_STORAGE_PROVIDER: "${provider}"`);
}