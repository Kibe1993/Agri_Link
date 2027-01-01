/**
 * Maps a `ListingType` (the 4-value wizard model) to the canonical
 * `PostingActivity` (the 8-value backend enum).
 *
 * Single source of truth — supersedes the inline `activityMap` in
 * `mobile/src/app/create/[step].tsx` and the implicit mapping on web.
 *
 * @listing-shared/activity-map
 */
import type { ListingType, PostingActivity } from "./form-types";

export const LISTING_TYPE_ACTIVITY_MAP: Record<ListingType, PostingActivity> = {
  produce: "sell_produce",
  products: "advertise_inputs",
  services: "offer_service",
  finance: "publish_institutional_offering",
};