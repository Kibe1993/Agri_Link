import { getSupabaseServer } from "@/lib/supabase/server";
import type { Category, CategoryAttribute, CategoryWithAttributes, CategoryTreeNode } from "@/types/category.types";
import { NotFoundError } from "@/types/auth.types";

export async function getCategoryTree(): Promise<CategoryTreeNode[]> {
  const supabase = await getSupabaseServer();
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
  const supabase = await getSupabaseServer();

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
  const supabase = await getSupabaseServer();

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
  const supabase = await getSupabaseServer();
  const { data } = await supabase
    .from("category")
    .select("*")
    .eq("id", categoryId)
    .maybeSingle();
  return (data as Category | null) ?? null;
}

export async function getSubcategories(parentId: string): Promise<Category[]> {
  const supabase = await getSupabaseServer();
  const { data } = await supabase
    .from("category")
    .select("*")
    .eq("parent_id", parentId)
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  return (data as Category[] | null) ?? [];
}