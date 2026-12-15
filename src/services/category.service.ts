import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { requirePermission } from "@/lib/permissions";
import type { Category, CategoryAttribute, CategoryWithAttributes, CategoryTreeNode, OfferingFamily } from "@/types/category.types";
import type { Session } from "@/types/auth.types";
import { NotFoundError } from "@/types/auth.types";
import { z } from "zod";

export async function getCategoryTree(): Promise<CategoryTreeNode[]> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("category")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error || !data) return [];
  const categories = data as Category[];

  const { data: attrsData } = await supabase
    .from("category_attribute")
    .select("*")
    .order("sort_order", { ascending: true });

  const attrsByCategory = new Map<string, CategoryAttribute[]>();
  for (const attr of (attrsData as CategoryAttribute[] | null) ?? []) {
    const existing = attrsByCategory.get(attr.category_id) ?? [];
    existing.push(attr);
    attrsByCategory.set(attr.category_id, existing);
  }

  const mainCategories = categories.filter((c) => c.parent_id === null);
  return mainCategories.map((parent) => buildTree(parent, categories, attrsByCategory));
}

function buildTree(
  parent: Category,
  all: Category[],
  attrsByCategory: Map<string, CategoryAttribute[]>,
): CategoryTreeNode {
  const children = all
    .filter((c) => c.parent_id === parent.id)
    .map((child) => buildTree(child, all, attrsByCategory));
  return {
    ...parent,
    subcategories: children,
    attributes: attrsByCategory.get(parent.id) ?? [],
  };
}

export async function getCategoryWithAttributes(categoryId: string): Promise<CategoryWithAttributes> {
  const supabase = await getSupabasePublic();

  const { data: category, error: catError } = await supabase
    .from("category")
    .select("*")
    .eq("id", categoryId)
    .eq("is_active", true)
    .maybeSingle();

  if (catError || !category) throw new NotFoundError("Category not found");

  const { data: attrs, error: attrError } = await supabase
    .from("category_attribute")
    .select("*")
    .eq("category_id", categoryId)
    .order("sort_order", { ascending: true });

  if (attrError) throw new Error(`Failed to load attributes: ${attrError.message}`);

  return {
    ...(category as Category),
    attributes: (attrs as CategoryAttribute[] | null) ?? [],
  };
}

export async function getCategoryBySlug(slug: string): Promise<CategoryWithAttributes | null> {
  const supabase = await getSupabasePublic();

  const { data: category, error: catError } = await supabase
    .from("category")
    .select("*")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (catError || !category) return null;

  const { data: attrs, error: attrError } = await supabase
    .from("category_attribute")
    .select("*")
    .eq("category_id", (category as Category).id)
    .order("sort_order", { ascending: true });

  if (attrError) return null;

  return {
    ...(category as Category),
    attributes: (attrs as CategoryAttribute[] | null) ?? [],
  };
}

export async function getCategoryById(categoryId: string): Promise<Category | null> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("category")
    .select("*")
    .eq("id", categoryId)
    .maybeSingle();
  return (data as Category | null) ?? null;
}

export async function getSubcategories(parentId: string): Promise<Category[]> {
  const supabase = await getSupabasePublic();
  const { data } = await supabase
    .from("category")
    .select("*")
    .eq("parent_id", parentId)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  return (data as Category[] | null) ?? [];
}

const createCategorySchema = z.object({
  name: z.string().min(1).max(100),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/),
  description: z.string().max(500).optional(),
  parent_id: z.string().uuid().optional(),
  image_url: z.string().url().optional(),
  sort_order: z.number().int().min(0).optional(),
});

const updateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  image_url: z.string().url().nullable().optional(),
  sort_order: z.number().int().min(0).optional(),
  is_active: z.boolean().optional(),
});

export async function createCategory(
  session: Session,
  input: z.infer<typeof createCategorySchema>,
): Promise<Category> {
  requirePermission(session, "admin:pricing:update");

  const parsed = createCategorySchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid category: ${parsed.error.message}`);
  }

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      parent_id: parsed.data.parent_id ?? null,
      image_url: parsed.data.image_url ?? null,
      sort_order: parsed.data.sort_order ?? 0,
      is_active: true,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to create category: ${error?.message ?? "unknown"}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "category_create",
    entity_type: "category",
    entity_id: (data as Category).id,
    after: { name: parsed.data.name, slug: parsed.data.slug },
  });

  return data as Category;
}

export async function updateCategory(
  session: Session,
  categoryId: string,
  input: z.infer<typeof updateCategorySchema>,
): Promise<Category> {
  requirePermission(session, "admin:pricing:update");

  const parsed = updateCategorySchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(`Invalid category update: ${parsed.error.message}`);
  }

  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("category")
    .select("*")
    .eq("id", categoryId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Category not found");
  const previous = existing as Category;

  const { data, error } = await supabase
    .from("category")
    .update(parsed.data)
    .eq("id", categoryId)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(`Failed to update category: ${error?.message ?? "unknown"}`);
  }

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "category_update",
    entity_type: "category",
    entity_id: categoryId,
    before: { name: previous.name, is_active: previous.is_active },
    after: parsed.data,
  });

  return data as Category;
}

export async function deactivateCategory(
  session: Session,
  categoryId: string,
): Promise<void> {
  requirePermission(session, "admin:pricing:update");
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("category")
    .select("*")
    .eq("id", categoryId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Category not found");
  const previous = existing as Category;

  const { error } = await supabase
    .from("category")
    .update({ is_active: false })
    .eq("id", categoryId);

  if (error) throw new Error(`Failed to deactivate category: ${error.message}`);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: "category_deactivate",
    entity_type: "category",
    entity_id: categoryId,
    before: { is_active: previous.is_active },
    after: { is_active: false },
  });
}
export async function listCategoriesByOfferingFamily(
  family: OfferingFamily,
): Promise<Category[]> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("category")
    .select("*")
    .eq("applicable_offering_family", family)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error(`Failed to list categories by family: ${error.message}`);
  return (data as Category[] | null) ?? [];
}

export async function listTopLevelCategoriesGroupedByFamily(): Promise<
  Record<OfferingFamily, Category[]>
> {
  const supabase = await getSupabasePublic();
  const { data, error } = await supabase
    .from("category")
    .select("*")
    .is("parent_id", null)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) throw new Error(`Failed to list top-level categories: ${error.message}`);
  const categories = (data as Category[] | null) ?? [];

  const grouped: Record<OfferingFamily, Category[]> = {
    physical_product: [],
    professional_service: [],
    institutional_offer: [],
  };

  for (const cat of categories) {
    const family = cat.applicable_offering_family;
    grouped[family].push(cat);
  }

  return grouped;
}