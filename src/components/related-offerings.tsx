import Link from "next/link";
import { getSupabasePublic } from "@/lib/supabase/public";
import { CrossMarketDiscovery } from "@/components/cross-market-discovery";

type Props = {
  categoryId: string;
  excludeId: string;
};

export async function RelatedOfferings({ categoryId, excludeId }: Props) {
  const supabase = await getSupabasePublic();

  const { data: relationships } = await supabase
    .from("category_relationship")
    .select("target_category_id")
    .eq("source_category_id", categoryId);

  if (!relationships || relationships.length === 0) return null;

  const relatedCategoryIds = relationships.map((r) => r.target_category_id);

  const { data: services } = await supabase
    .from("service_offering")
    .select("id, title, category:category_id (name)")
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .in("category_id", relatedCategoryIds)
    .neq("id", excludeId)
    .order("created_at", { ascending: false })
    .limit(4);

  const { data: institutional } = await supabase
    .from("institutional_offering")
    .select("id, title, category:category_id (name)")
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .in("category_id", relatedCategoryIds)
    .neq("id", excludeId)
    .order("created_at", { ascending: false })
    .limit(4);

  const items: Array<{
    id: string;
    title: string;
    offering_family: string;
    category_name: string | null;
  }> = [];

  for (const s of (services ?? []) as Array<{ id: string; title: string; category: { name: string } | null }>) {
    items.push({
      id: s.id,
      title: s.title,
      offering_family: "professional_service",
      category_name: s.category?.name ?? null,
    });
  }

  for (const i of (institutional ?? []) as Array<{ id: string; title: string; category: { name: string } | null }>) {
    items.push({
      id: i.id,
      title: i.title,
      offering_family: "institutional_offer",
      category_name: i.category?.name ?? null,
    });
  }

  if (items.length === 0) return null;

  return <CrossMarketDiscovery items={items} />;
}