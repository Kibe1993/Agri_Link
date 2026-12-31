import { getEnv } from "@/lib/env";

export type ImageTransformOptions = {
  width?: number;
  height?: number;
  quality?: number;
  /** Cloudinary crop mode. Defaults to "fill" (crop to exact dimensions). */
  crop?: "fill" | "scale" | "limit" | "fit" | "pad";
  /** Request auto format (AVIF/WebP) negotiation. Defaults to true. */
  autoFormat?: boolean;
};

const CLOUDINARY_HOST = "https://res.cloudinary.com";
const TRANSFORM_PREFIX_RE = /^(c_|w_|h_|q_|f_|g_|a_|e_|so_|fl_|b_|o_|r_|t_)/;

function buildTransformString(options: ImageTransformOptions): string {
  const segments: string[] = [];
  const crop = options.crop ?? "fill";
  segments.push(`c_${crop}`);
  if (options.width != null) segments.push(`w_${options.width}`);
  if (options.height != null) segments.push(`h_${options.height}`);
  if (options.quality != null) segments.push(`q_${options.quality}`);
  if (options.autoFormat !== false) segments.push("f_auto");
  return segments.join(",");
}

/**
 * Injects Cloudinary delivery transforms into a Cloudinary image URL.
 *
 * Without transforms the device downloads the full-resolution original over
 * Kenyan mobile data. This inserts c_fill/c_limit, width, height, quality and
 * f_auto (AVIF/WebP) segments so the device fetches a right-sized, modern-
 * format derivative — mirroring the web's `c_fill,w_400,h_400,q_80` thumbnails
 * and next/image optimisation.
 *
 * Non-Cloudinary URLs are returned unchanged. If the env is not loaded yet the
 * original URL is returned (defensive on early render paths).
 */
export function getOptimizedImageUrl(
  url: string | null | undefined,
  options: ImageTransformOptions = {},
): string | null {
  if (!url) return null;
  if (!url.startsWith(CLOUDINARY_HOST)) return url;

  let cloudName: string;
  try {
    cloudName = getEnv().EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME;
  } catch {
    return url;
  }

  const prefix = `${CLOUDINARY_HOST}/${cloudName}/`;
  if (!url.startsWith(prefix)) return url;

  const afterCloud = url.slice(prefix.length);
  const segments = afterCloud.split("/");
  if (segments.length < 3 || segments[1] !== "upload") return url;

  const transformStr = buildTransformString(options);
  const maybeTransform = segments[2] ?? "";
  if (TRANSFORM_PREFIX_RE.test(maybeTransform)) {
    segments[2] = transformStr;
  } else {
    segments.splice(2, 0, transformStr);
  }
  return prefix + segments.join("/");
}

/** Thumbnail preset matching the web's card derivative (c_fill,w_400,h_300,q_80,f_auto). */
export function getThumbnailUrl(url: string | null | undefined): string | null {
  return getOptimizedImageUrl(url, { width: 400, height: 300, quality: 80, crop: "fill" });
}

/** Full-width gallery preset — scaled down to a phone-reasonable width, no crop. */
export function getGalleryImageUrl(url: string | null | undefined): string | null {
  return getOptimizedImageUrl(url, { width: 1080, quality: 80, crop: "limit" });
}
/** Feed-card inline preset — 800px wide, no crop (c_limit never upscales). */
export function getCardImageUrl(url: string | null | undefined): string | null {
  return getOptimizedImageUrl(url, { width: 800, quality: 80, crop: "limit" });
}