import type { Database } from "@/types/database.types";

export type TargetCategory = Database["public"]["Enums"]["target_category_enum"];
export type ReactionType = Database["public"]["Enums"]["reaction_type_enum"];
export type CommentStatus = Database["public"]["Enums"]["comment_status_enum"];
export type CommentReportReason = Database["public"]["Enums"]["comment_report_reason_enum"];
export type CommentModerationAction = Database["public"]["Enums"]["comment_moderation_action_enum"];
export type ShareMethod = Database["public"]["Enums"]["share_method_enum"];
export type ShareStatus = Database["public"]["Enums"]["share_status_enum"];
export type FilterCategory = Database["public"]["Enums"]["filter_category_enum"];

export type OfferingCategory = "listings" | "services" | "institutions";

export type OfferingTargetRef = {
  category: OfferingCategory;
  offeringId: string;
};

export type CommentAuthorSummary = {
  profileId: string;
  fullName: string | null;
  username: string | null;
  profileImageUrl: string | null;
};

export type CommentDto = {
  id: string;
  author: CommentAuthorSummary;
  body: string;
  depth: number;
  path: string;
  createdAt: string;
  editedAt: string | null;
  deletedAt: string | null;
  likeCount: number;
  dislikeCount: number;
  replyCount: number;
  ownReaction: ReactionType | null;
  canEdit: boolean;
  canDelete: boolean;
  status: CommentStatus;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasMore: boolean;
};

export type ReactionState = {
  ownReaction: ReactionType | null;
  likeCount: number;
  dislikeCount: number;
};

export type FilterResult =
  | { allowed: true }
  | { allowed: false; flagged: boolean; category: FilterCategory; matchedPatterns: Record<string, unknown> };

export type CommentReportQueueItem = {
  reportId: string;
  commentId: string;
  commentBody: string;
  commentStatus: CommentStatus;
  reporterProfileId: string;
  reporterFullName: string | null;
  reason: CommentReportReason;
  description: string | null;
  reportStatus: string;
  createdAt: string;
  targetCategory: TargetCategory;
  offeringId: string;
};

export class FilterRejectedError extends Error {
  readonly statusCode: number;
  constructor(message = "Your comment could not be posted. Please review our community guidelines.") {
    super(message);
    this.name = "FilterRejectedError";
    this.statusCode = 422;
  }
}

export class RateLimitExceededError extends Error {
  readonly statusCode: number;
  constructor(message = "You are posting too quickly. Please wait a moment.") {
    super(message);
    this.name = "RateLimitExceededError";
    this.statusCode = 429;
  }
}

export const TARGET_CATEGORY_MAP: Record<OfferingCategory, TargetCategory> = {
  listings: "listing",
  services: "service_offering",
  institutions: "institutional_offering",
};

export const OFFERING_CATEGORY_MAP: Record<TargetCategory, OfferingCategory> = {
  listing: "listings",
  service_offering: "services",
  institutional_offering: "institutions",
};