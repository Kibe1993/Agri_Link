"use client";

import { useState } from "react";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import type { CategoryTreeNode } from "@/types/category.types";
import type { County as CountyType } from "@/types/auth.types";
import styles from "./filter-sidebar.module.css";

type Props = {
  categoryTree: CategoryTreeNode[];
  counties: CountyType[];
  action?: string;
  clearHref?: string;
  fixedCategory?: string;
  showCategory?: boolean;
  currentFilters: {
    q?: string;
    category?: string;
    county?: string;
    minPrice?: string;
    maxPrice?: string;
    condition?: string;
    sort?: string;
  };
};

export function FilterSidebar({
  categoryTree,
  counties,
  currentFilters,
  action = "/marketplace",
  clearHref = "/marketplace",
  fixedCategory,
  showCategory = true,
}: Props) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  return (
    <div className={styles.filterShell}>
      <button
        type="button"
        className={styles.mobileToggle}
        aria-expanded={filtersOpen}
        aria-controls="marketplace-filter-panel"
        onClick={() => setFiltersOpen((open) => !open)}
      >
        <SlidersHorizontal aria-hidden="true" />
        {filtersOpen ? "Hide filters" : "Show filters"}
      </button>

      <aside
        id="marketplace-filter-panel"
        className={`${styles.sidebar} ${filtersOpen ? styles.sidebarOpen : ""}`}
        aria-label="Marketplace filters"
      >
        <div className={styles.sidebarHeader}>
          <h2 className={styles.title}>Filters</h2>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Hide filters"
            onClick={() => setFiltersOpen(false)}
          >
            <X aria-hidden="true" />
          </button>
        </div>

        <form action={action} method="get" className={styles.form}>
          {fixedCategory && <input type="hidden" name="category" value={fixedCategory} />}
          {currentFilters.sort && <input type="hidden" name="sort" value={currentFilters.sort} />}
          <input type="hidden" name="page" value="1" />

          <div className={styles.section}>
            <label className={styles.label} htmlFor="filter-search">Search listings</label>
            <input
              id="filter-search"
              type="search"
              name="q"
              defaultValue={currentFilters.q ?? ""}
              placeholder="Maize, dairy, equipment…"
              className={styles.input}
            />
          </div>

          {showCategory && !fixedCategory && (
            <div className={styles.section}>
              <label className={styles.label} htmlFor="filter-category">Category</label>
              <select
                id="filter-category"
                name="category"
                defaultValue={currentFilters.category ?? ""}
                className={styles.select}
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
          )}

          <div className={styles.section}>
            <label className={styles.label} htmlFor="filter-county">County</label>
            <select
              id="filter-county"
              name="county"
              defaultValue={currentFilters.county ?? ""}
              className={styles.select}
            >
              <option value="">All counties</option>
              {counties.map((county) => (
                <option key={county.id} value={county.id}>{county.name}</option>
              ))}
            </select>
          </div>

          <fieldset className={styles.priceSection}>
            <legend className={styles.label}>Price range (KES)</legend>
            <div className={styles.priceRow}>
              <label className="sr-only" htmlFor="filter-min-price">Minimum price in Kenyan shillings</label>
              <input
                id="filter-min-price"
                type="number"
                name="minPrice"
                min="0"
                inputMode="numeric"
                defaultValue={currentFilters.minPrice ?? ""}
                placeholder="Min"
                className={styles.input}
              />
              <span className={styles.dash} aria-hidden="true">—</span>
              <label className="sr-only" htmlFor="filter-max-price">Maximum price in Kenyan shillings</label>
              <input
                id="filter-max-price"
                type="number"
                name="maxPrice"
                min="0"
                inputMode="numeric"
                defaultValue={currentFilters.maxPrice ?? ""}
                placeholder="Max"
                className={styles.input}
              />
            </div>
          </fieldset>

          <div className={styles.section}>
            <label className={styles.label} htmlFor="filter-condition">Condition</label>
            <select
              id="filter-condition"
              name="condition"
              defaultValue={currentFilters.condition ?? ""}
              className={styles.select}
            >
              <option value="">Any condition</option>
              <option value="new">New</option>
              <option value="used">Used</option>
              <option value="refurbished">Refurbished</option>
              <option value="not_applicable">Not applicable</option>
            </select>
          </div>

          <div className={styles.formActions}>
            <button type="submit" className={styles.applyButton}>Apply filters</button>
            <Link href={clearHref} className={styles.clearLink}>Clear all filters</Link>
          </div>
        </form>
      </aside>
    </div>
  );
}
