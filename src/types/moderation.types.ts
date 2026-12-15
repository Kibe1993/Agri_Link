export type ModerationDecision = "approve" | "reject" | "corrections" | "suspend";

export type OfferingFamily = "listing" | "service" | "institutional";

export type ModerationQueueItem = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  reference: string;
  created_at: string;
  category_name: string;
  seller_name: string | null;
  seller_account_type: string;
  primary_image_url: string | null;
  status: string;
  moderation_status: string;
  family: OfferingFamily;
};

export type ModerationQueueResult = {
  items: ModerationQueueItem[];
  total: number;
  page: number;
  pageSize: number;
};

export type ModerationDecisionInput = {
  decision: ModerationDecision;
  reason?: string;
  notes?: string;
};