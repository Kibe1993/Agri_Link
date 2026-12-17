import { redirect } from "next/navigation";
import { Link2 } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { requirePermission } from "@/lib/permissions";
import { listMappings } from "@/services/category-mapping.service";
import { listBrackets } from "@/services/pricing-bracket.service";
import { getSupabasePublic } from "@/lib/supabase/public";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { CategoryMappingManagement } from "@/components/admin/category-mapping-management";
import { AuditLogPanel } from "@/components/admin/audit-log-panel";

export const dynamic = "force-dynamic";

export default async function AdminCategoryMappingsPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  requirePermission(session, "admin:category:mapping:manage");

  const supabase = await getSupabasePublic();
  const [mappings, brackets, categoryResult] = await Promise.all([
    listMappings().catch(() => []),
    listBrackets().catch(() => []),
    supabase.from("category").select("id, name").eq("is_active", true).order("name"),
  ]);
  const categories = (categoryResult.data as { id: string; name: string }[] | null) ?? [];

  return (
    <div>
      <PageHeader
        title="Category mappings"
        description="Map categories to pricing brackets per activity. Changes are data-driven and apply to future listings only."
      />
      {mappings.length === 0 && brackets.length === 0 ? (
        <EmptyState icon={Link2} title="No category mappings" message="Create pricing brackets first, then add category mappings." />
      ) : (
        <CategoryMappingManagement mappings={mappings} brackets={brackets} categories={categories} />
      )}
      <AuditLogPanel entityTypes={["category_bracket_mapping"]} />
    </div>
  );
}