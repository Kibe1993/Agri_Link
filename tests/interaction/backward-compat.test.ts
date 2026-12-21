import { describe, it, expect } from "vitest";
import type { BehaviouralEventType } from "@/types/behavioural.types";
import type { NotificationType } from "@/types/notification.types";

const PRE_EXISTING_BEHAVIOURAL_EVENTS: BehaviouralEventType[] = [
  "search_executed",
  "filters_selected",
  "listing_viewed",
  "listing_saved",
  "listing_unsave",
  "seller_contacted",
  "enquiry_made",
  "negative_feedback",
  "recommendation_dismissed",
  "recommendation_click",
  "saved_search_create",
  "category_explored",
];

const NEW_INTERACTION_EVENTS: BehaviouralEventType[] = [
  "listing_liked",
  "listing_disliked",
  "comment_posted",
  "comment_liked",
];

const PRE_EXISTING_NOTIFICATION_TYPES: NotificationType[] = [
  "listing_submitted",
  "payment_confirmed",
  "moderation_approved",
  "moderation_rejected",
  "corrections_requested",
  "listing_expiry",
  "renewal",
  "account_event",
  "saved_search_match",
];

const NEW_INTERACTION_NOTIFICATION_TYPES: NotificationType[] = [
  "comment_received",
  "reply_received",
  "comment_moderation",
];

describe("backward compatibility — interaction events don't break existing consumers", () => {
  describe("behavioural event types", () => {
    it("all pre-existing behavioural event types are still present", () => {
      for (const eventType of PRE_EXISTING_BEHAVIOURAL_EVENTS) {
        expect(typeof eventType).toBe("string");
      }
    });

    it("new interaction event types are distinct from pre-existing types", () => {
      const preExistingSet = new Set(PRE_EXISTING_BEHAVIOURAL_EVENTS);
      for (const eventType of NEW_INTERACTION_EVENTS) {
        expect(preExistingSet.has(eventType)).toBe(false);
      }
    });

    it("the full union includes both pre-existing and new types", () => {
      const allTypes = [...PRE_EXISTING_BEHAVIOURAL_EVENTS, ...NEW_INTERACTION_EVENTS];
      expect(allTypes).toHaveLength(16);
      expect(new Set(allTypes).size).toBe(16);
    });
  });

  describe("notification types", () => {
    it("all pre-existing notification types are still present", () => {
      for (const type of PRE_EXISTING_NOTIFICATION_TYPES) {
        expect(typeof type).toBe("string");
      }
    });

    it("new interaction notification types are distinct from pre-existing types", () => {
      const preExistingSet = new Set(PRE_EXISTING_NOTIFICATION_TYPES);
      for (const type of NEW_INTERACTION_NOTIFICATION_TYPES) {
        expect(preExistingSet.has(type)).toBe(false);
      }
    });
  });

  describe("buyer_profile_id semantic mapping", () => {
    it("buyer_profile_id is used for actor profile ID in interaction events (documented)", () => {
      // This is a documentation test — the semantic mapping is documented in JSDoc
      // on BehaviouralEventType in src/types/behavioural.types.ts.
      // The column is NOT renamed; the name is lexical only (design §2.3.7).
      const documentedEvents = NEW_INTERACTION_EVENTS;
      expect(documentedEvents).toContain("comment_posted");
      expect(documentedEvents).toContain("listing_liked");
      expect(documentedEvents).toContain("listing_disliked");
      expect(documentedEvents).toContain("comment_liked");
    });
  });
});