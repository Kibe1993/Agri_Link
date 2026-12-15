import { Globe } from "lucide-react";
import { getGeoHierarchy } from "@/services/geo.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export default async function AdminGeoPage() {
  let hierarchy: Awaited<ReturnType<typeof getGeoHierarchy>> = [];
  let error: string | null = null;

  try {
    hierarchy = await getGeoHierarchy();
  } catch (err) {
    error = err instanceof Error ? err.message : "Failed to load geo hierarchy";
  }

  return (
    <div className={styles.page}>
      <PageHeader
        title="Geo management"
        description="Manage the geographical hierarchy: countries, regions, counties, constituencies, sub-counties, wards, and localities."
      />

      {error && <div className={styles.error}>{error}</div>}

      {hierarchy.length === 0 && !error ? (
        <EmptyState icon={Globe} title="No geo entities" message="No geo entities found. Seed the hierarchy to begin." />
      ) : (
        <div className={styles.tree}>
          {hierarchy.map((entity) => (
            <div key={entity.id} className={styles.entity}>
              <span className={styles.entityType}>{entity.entity_type}</span>
              <span className={styles.entityName}>{entity.name}</span>
              {entity.is_verified && <span className={styles.verified}>Verified</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}