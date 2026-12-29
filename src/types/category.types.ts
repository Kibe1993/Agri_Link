export type AttributeDataType = "text" | "number" | "select" | "boolean";

export type OfferingFamily = "physical_product" | "professional_service" | "institutional_offer";

export type ListingType = "produce" | "products" | "services" | "finance";

export type CategoryType = "produce" | "livestock" | "services" | "equipment" | "inputs" | "institutional";

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parent_id: string | null;
  image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  applicable_offering_family: OfferingFamily;
  listing_type: ListingType;
  category_type: CategoryType;
};

export type CategoryAttribute = {
  id: string;
  category_id: string;
  attribute_name: string;
  attribute_key: string;
  data_type: AttributeDataType;
  is_required: boolean;
  is_filterable: boolean;
  options: string[] | null;
  sort_order: number;
};

export type CategoryWithAttributes = Category & {
  attributes: CategoryAttribute[];
};

export type CategoryTreeNode = Category & {
  subcategories: CategoryTreeNode[];
  attributes: CategoryAttribute[];
};

export type CategoryWithParent = Category & {
  parent: Pick<Category, "id" | "name" | "slug"> | null;
};