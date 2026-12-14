import type { CategoryAttribute } from "@/types/category.types";
import styles from "./category-filter-panel.module.css";

type Props = {
  attributes: CategoryAttribute[];
  selectedAttributes: Record<string, unknown>;
  onAttributeChange: (key: string, value: unknown) => void;
};

export function CategoryFilterPanel({ attributes, selectedAttributes, onAttributeChange }: Props) {
  if (attributes.length === 0) return null;

  return (
    <div className={styles.panel}>
      <h3 className={styles.title}>Category filters</h3>
      {attributes.map((attr) => (
        <div key={attr.id} className={styles.filterControl}>
          <label className={styles.label}>{attr.attribute_name}</label>
          {attr.data_type === "select" && attr.options ? (
            <select
              className={styles.select}
              value={(selectedAttributes[attr.attribute_key] as string) ?? ""}
              onChange={(e) => onAttributeChange(attr.attribute_key, e.target.value || undefined)}
            >
              <option value="">Any</option>
              {attr.options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
            </select>
          ) : attr.data_type === "number" ? (
            <div className={styles.rangeRow}>
              <input
                type="number"
                placeholder="Min"
                className={styles.numberInput}
                value={(selectedAttributes[`${attr.attribute_key}_min`] as number | string) ?? ""}
                onChange={(e) => onAttributeChange(`${attr.attribute_key}_min`, e.target.value ? Number(e.target.value) : undefined)}
              />
              <input
                type="number"
                placeholder="Max"
                className={styles.numberInput}
                value={(selectedAttributes[`${attr.attribute_key}_max`] as number | string) ?? ""}
                onChange={(e) => onAttributeChange(`${attr.attribute_key}_max`, e.target.value ? Number(e.target.value) : undefined)}
              />
            </div>
          ) : attr.data_type === "boolean" ? (
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={(selectedAttributes[attr.attribute_key] as boolean) ?? false}
              onChange={(e) => onAttributeChange(attr.attribute_key, e.target.checked || undefined)}
            />
          ) : (
            <input
              type="text"
              className={styles.textInput}
              value={(selectedAttributes[attr.attribute_key] as string) ?? ""}
              onChange={(e) => onAttributeChange(attr.attribute_key, e.target.value || undefined)}
            />
          )}
        </div>
      ))}
    </div>
  );
}