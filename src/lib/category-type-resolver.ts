import type { CategoryType } from "@/types/category.types";
import type { PostingActivity } from "@/types/unified-profile.types";

const ACTIVITY_TO_CATEGORY_TYPE: Partial<Record<PostingActivity, CategoryType>> = {
  sell_produce: "produce",
  sell_livestock: "livestock",
  advertise_inputs: "inputs",
  advertise_equipment: "equipment",
  offer_service: "services",
  publish_institutional_offering: "institutional",
};

/**
 * Resolve the category type for tailored form fields.
 * When a predefined category is selected, use its category_type.
 * When a custom category is entered (category is null), derive from the activity.
 */
export function resolveCategoryType(
  category: { category_type: CategoryType } | null,
  activity: PostingActivity,
): CategoryType {
  if (category) return category.category_type;
  return ACTIVITY_TO_CATEGORY_TYPE[activity] ?? "produce";
}