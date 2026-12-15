import { getAllRelationships } from "@/services/category-relationship.service";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { CategoryRelationshipManager } from "@/components/category-relationship-manager";
import type { Database } from "@/types/database.types";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

type Category = Database["public"]["Tables"]["category"]["Row"];

export default async function AdminCategoryRelationshipsPage() {
  const [relationships, { data: catData }] = await Promise.all([
    getAllRelationships(),
    (async () => {
      const supabase = await getSupabaseServiceRole();
      return supabase.from("category").select("*").order("name", { ascending: true });
    })(),
  ]);

  const categories = (catData as Category[] | null) ?? [];

  return (
    <div className={styles.page}>
      <PageHeader title="Category Relationships" />
      <p className={styles.note}>
        Manage relationships between categories for secondary suggestions.
        Relationships are admin-managed only — no AI inference.
      </p>
      <CategoryRelationshipManager relationships={relationships} categories={categories} />
    </div>
  );
}