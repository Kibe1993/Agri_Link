/**
 * calculateFeedImageSize — pure sizing utility for feed image presentation.
 *
 * Computes a fixed container size from a target aspect ratio (default 4:5
 * portrait). The image is rendered with `cover` inside this container —
 * controlled cropping, no letterboxing, no blurred backgrounds.
 *
 * The container has a consistent size regardless of the image's natural
 * dimensions. Tall images no longer make cards excessively long; short
 * images no longer leave large empty areas.
 *
 * Pure, deterministic — no React, no network, no storage, no side effects.
 */

export interface FeedImageInput {
  /** Available container width in logical pixels. */
  availableWidth: number;
  /**
   * Target container aspect ratio (width / height).
   * Default 4/5 (portrait feed — slightly taller than wide).
   * Examples: 4/5 = portrait, 1 = square, 4/3 = landscape, 16/9 = wide.
   */
  targetAspectRatio?: number;
  /** Maximum container height. Pass null/undefined for no cap. */
  maxHeight?: number | null;
}

export interface FeedImageSize {
  /** Container width in logical pixels. */
  width: number;
  /** Container height in logical pixels. */
  height: number;
  /** Aspect ratio used for the calculation. */
  aspectRatio: number;
  /** `true` when the height was capped by maxHeight. */
  constrainedByMaxHeight: boolean;
}

const isPositive = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value > 0;

export function calculateFeedImageSize({
  availableWidth,
  targetAspectRatio = 4 / 5,
  maxHeight,
}: FeedImageInput): FeedImageSize | null {
  if (!isPositive(availableWidth)) {
    return null;
  }

  // Guard against invalid target aspect ratio.
  const aspectRatio = isPositive(targetAspectRatio) ? targetAspectRatio : 4 / 5;

  let width = availableWidth;
  let height = width / aspectRatio;

  const constrainedByMaxHeight = isPositive(maxHeight) && height > maxHeight;

  if (constrainedByMaxHeight) {
    height = maxHeight!;
    width = height * aspectRatio;
  }

  return {
    width: Math.round(width * 100) / 100,
    height: Math.round(height * 100) / 100,
    aspectRatio,
    constrainedByMaxHeight,
  };
}