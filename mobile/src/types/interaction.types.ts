export type TargetCategory = "listing" | "service_offering" | "institutional_offering";
export type ReactionType = "like" | "dislike";
export type CommentStatus = "visible" | "hidden" | "removed";
export type CommentReportReason =
  | "unrelated_advertisement"
  | "spam"
  | "fraudulent_promotion"
  | "harassment"
  | "abuse"
  | "misleading_information"
  | "inappropriate_content"
  | "other";
export type CommentModerationAction = "hide" | "remove" | "restore";
export type ShareMethod = "native" | "copy_link" | "whatsapp" | "other";
export type ShareStatus = "initiated" | "completed";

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