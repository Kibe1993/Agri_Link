import Link from "next/link";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County as CountyType } from "@/types/auth.types";
import styles from "./filter-sidebar.module.css";

type Props = {
  categoryTree: CategoryTreeNode[];
  counties: CountyType[];
  currentFilters: {
    q?: string;
    category?: string;
    county?: string;
    minPrice?: string;
    maxPrice?: string;
    condition?: string;
  };
};

export function FilterSidebar({ categoryTree, counties, currentFilters }: Props) {
  return (
    <aside className={styles.sidebar}>
      <h2 className={styles.title}>Filters</h2>

      <div className={styles.section}>
        <label className={styles.label}>Search</label>
        <input
          type="text"
          defaultValue={currentFilters.q ?? ""}
          placeholder="Search listings..."
          className={styles.input}
          onChange={(e) => updateFilter("q", e.target.value)}
        />
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Category</label>
        <select
          defaultValue={currentFilters.category ?? ""}
          className={styles.select}
          onChange={(e) => updateFilter("category", e.target.value)}
        >
          <option value="">All categories</option>
          {categoryTree.map((cat) => (
            <optgroup key={cat.id} label={cat.name}>
              <option value={cat.id}>{cat.name}</option>
              {cat.subcategories.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {cat.name} → {sub.name}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>County</label>
        <select
          defaultValue={currentFilters.county ?? ""}
          className={styles.select}
          onChange={(e) => updateFilter("county", e.target.value)}
        >
          <option value="">All counties</option>
          {counties.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Price range (KES)</label>
        <div className={styles.priceRow}>
          <input
            type="number"
            defaultValue={currentFilters.minPrice ?? ""}
            placeholder="Min"
            className={styles.input}
            onChange={(e) => updateFilter("minPrice", e.target.value)}
          />
          <span className={styles.dash}>—</span>
          <input
            type="number"
            defaultValue={currentFilters.maxPrice ?? ""}
            placeholder="Max"
            className={styles.input}
            onChange={(e) => updateFilter("maxPrice", e.target.value)}
          />
        </div>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Condition</label>
        <select
          defaultValue={currentFilters.condition ?? ""}
          className={styles.select}
          onChange={(e) => updateFilter("condition", e.target.value)}
        >
          <option value="">Any condition</option>
          <option value="new">New</option>
          <option value="used">Used</option>
          <option value="refurbished">Refurbished</option>
          <option value="not_applicable">Not applicable</option>
        </select>
      </div>

      <Link href="/marketplace" className={styles.clearLink}>
        Clear all filters
      </Link>
    </aside>
  );
}

function updateFilter(key: string, value: string) {
  const url = new URL(window.location.href);
  if (value) {
    url.searchParams.set(key, value);
  } else {
    url.searchParams.delete(key);
  }
  url.searchParams.set("page", "1");
  window.location.href = url.toString();
}