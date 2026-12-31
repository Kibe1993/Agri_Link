/**
 * URL-keyed aspect-ratio cache for responsive image containers.
 *
 * Strategy: "learn once, apply next time".
 * - First view: caller passes `defaultAspect` (e.g. 4/3) → height reserved, no shift.
 * - `expo-image` `onLoad` fires with natural dimensions → `set()` stores `width/height`.
 * - Repeat view: `getHeight()` reads the cached aspect synchronously before paint → no shift.
 *
 * Pure TS — no React, no persistence, no backend metadata.
 * Spec §10.4.1 R5/R9, design §2.2.4.
 */

type Bounds = {
  min: number;
  max: number;
  defaultAspect: number;
};

const cache = new Map<string, number>();

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Store the aspect ratio (width / height) for a given URL. No-op on degenerate dims. */
function set(url: string, width: number, height: number): void {
  if (width > 0 && height > 0) {
    cache.set(url, width / height);
  }
}

/**
 * Compute the display height for a URL at a given display width.
 * Uses the cached aspect ratio if available, else `bounds.defaultAspect`.
 * Always clamped to `[bounds.min, bounds.max]`.
 */
function getHeight(url: string, displayWidth: number, bounds: Bounds): number {
  const aspect = cache.get(url) ?? bounds.defaultAspect;
  return clamp(displayWidth / aspect, bounds.min, bounds.max);
}

/** Read the cached aspect ratio for a URL (undefined if not cached). */
function get(url: string): number | undefined {
  return cache.get(url);
}

/** Clear the cache (for tests). */
function clear(): void {
  cache.clear();
}

export const aspectRatioCache = {
  set,
  getHeight,
  get,
  clear,
};