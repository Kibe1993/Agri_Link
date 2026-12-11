import type { ListingStatus } from "@/types/listing.types";

const VALID_TRANSITIONS: Record<ListingStatus, ListingStatus[]> = {
  draft: ["awaiting_payment", "suspended"],
  awaiting_payment: ["payment_processing", "draft", "suspended"],
  payment_processing: ["pending_review", "active", "draft", "suspended"],
  pending_review: ["active", "rejected", "draft", "suspended"],
  active: ["sold", "expired", "suspended", "draft"],
  rejected: ["draft", "suspended"],
  sold: ["draft"],
  expired: ["draft", "suspended"],
  suspended: ["draft", "active"],
};

export function canTransition(from: ListingStatus, to: ListingStatus): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function getValidTransitions(from: ListingStatus): ListingStatus[] {
  return VALID_TRANSITIONS[from] ?? [];
}

export class InvalidTransitionError extends Error {
  readonly statusCode: number;
  constructor(from: ListingStatus, to: ListingStatus) {
    super(`Cannot transition from "${from}" to "${to}"`);
    this.name = "InvalidTransitionError";
    this.statusCode = 422;
  }
}