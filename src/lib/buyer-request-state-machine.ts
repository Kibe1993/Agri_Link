import type { BuyerRequestStatus } from "@/types/buyer-request.types";

const validTransitions: Record<BuyerRequestStatus, BuyerRequestStatus[]> = {
  active: ["paused", "fulfilled", "expired", "deleted"],
  paused: ["active", "deleted"],
  fulfilled: ["deleted"],
  expired: ["active", "deleted"],
  deleted: [],
};

export function canTransition(from: BuyerRequestStatus, to: BuyerRequestStatus): boolean {
  const allowed = validTransitions[from];
  return allowed.includes(to);
}

export function getValidTransitions(from: BuyerRequestStatus): BuyerRequestStatus[] {
  return validTransitions[from];
}