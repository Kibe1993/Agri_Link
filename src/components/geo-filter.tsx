import type { GeoHierarchyNode, GeoEntityType } from "@/types/geo.types";
import styles from "./geo-filter.module.css";

type Props = {
  hierarchy: GeoHierarchyNode[];
  selectedEntityId: string | null;
  onEntityChange: (entityId: string | null) => void;
};

const LEVELS: { type: GeoEntityType; label: string }[] = [
  { type: "county", label: "County" },
  { type: "constituency", label: "Constituency" },
  { type: "sub_county", label: "Sub-county" },
  { type: "ward", label: "Ward" },
  { type: "locality", label: "Locality" },
];

export function GeoFilter({ hierarchy, selectedEntityId, onEntityChange }: Props) {
  const counties = hierarchy.filter((n) => n.entity_type === "county");

  const selectedCounty = selectedEntityId
    ? findInTree(counties, selectedEntityId)
    : null;

  const availableConstituencies = selectedCounty?.children.filter(
    (c) => c.entity_type === "constituency",
  ) ?? [];

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Location</h3>

      <div className={styles.section}>
        <label className={styles.label}>{LEVELS[0]!.label}</label>
        <select
          className={styles.select}
          value={selectedCounty?.id ?? ""}
          onChange={(e) => onEntityChange(e.target.value || null)}
        >
          <option value="">All counties</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {availableConstituencies.length > 0 && (
        <div className={styles.section}>
          <label className={styles.label}>{LEVELS[1]!.label}</label>
          <select
            className={styles.select}
            value={selectedEntityId ?? ""}
            onChange={(e) => onEntityChange(e.target.value || null)}
          >
            <option value="">All constituencies</option>
            {availableConstituencies.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}

function findInTree(nodes: GeoHierarchyNode[], targetId: string): GeoHierarchyNode | null {
  for (const node of nodes) {
    if (node.id === targetId) return node;
    const found = findInTree(node.children, targetId);
    if (found) return found;
  }
  return null;
}