"use client";

import { useState, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import type { CategoryTreeNode, CategoryAttribute } from "@/types/category.types";
import type { County as CountyType } from "@/types/auth.types";
import { CategoryFilterPanel } from "./category-filter-panel";
import { BottomSheet } from "./ui/bottom-sheet";
import styles from "./filter-sidebar.module.css";

type Props = {
  categoryTree: CategoryTreeNode[];
  counties: CountyType[];
  basePath?: string;
  currentFilters: {
    q?: string;
    category?: string;
    county?: string;
    locality?: string;
    minPrice?: string;
    maxPrice?: string;
    sellerType?: string;
    condition?: string;
    sort?: string;
    attributes?: string;
    isSupplier?: string;
  };
};

export function FilterSidebar({ categoryTree, counties, currentFilters, basePath = "/marketplace" }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, unknown>>(
    () => parseAttributes(currentFilters.attributes),
  );
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateFilter = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.set("page", "1");
      router.push(`${basePath}?${params.toString()}`);
    },
    [router, searchParams, basePath],
  );

  const filterableAttributes = useMemo<CategoryAttribute[]>(() => {
    if (!currentFilters.category) return [];
    return findCategoryAttributes(categoryTree, currentFilters.category).filter((a) => a.is_filterable);
  }, [categoryTree, currentFilters.category]);

  const activeFilterCount = useMemo(() => {
    const keys: Array<keyof typeof currentFilters> = [
      "q", "category", "county", "locality", "minPrice", "maxPrice",
      "sellerType", "condition", "attributes", "isSupplier",
    ];
    return keys.filter((k) => {
      const v = currentFilters[k];
      return v && v !== "" && k !== "sort";
    }).length;
  }, [currentFilters]);

  const handleAttributeChange = useCallback(
    (key: string, value: unknown) => {
      setSelectedAttributes((prev) => {
        const next = { ...prev };
        if (value === undefined || value === "" || value === false) {
          delete next[key];
        } else {
          next[key] = value;
        }
        updateFilter("attributes", Object.keys(next).length > 0 ? JSON.stringify(next) : "");
        return next;
      });
    },
    [updateFilter],
  );

  const filterPanel = (
    <>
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

      <CategoryFilterPanel
        attributes={filterableAttributes}
        selectedAttributes={selectedAttributes}
        onAttributeChange={handleAttributeChange}
      />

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
        <label className={styles.label}>Locality</label>
        <input
          type="text"
          defaultValue={currentFilters.locality ?? ""}
          placeholder="e.g. Kasarani"
          className={styles.input}
          onChange={(e) => updateFilter("locality", e.target.value)}
        />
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
        <label className={styles.label}>Seller type</label>
        <select
          defaultValue={currentFilters.sellerType ?? ""}
          className={styles.select}
          onChange={(e) => updateFilter("sellerType", e.target.value)}
        >
          <option value="">All sellers</option>
          <option value="individual">Individual</option>
          <option value="business">Business</option>
          <option value="service_provider">Service provider</option>
        </select>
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

      <div className={styles.section}>
        <label className={styles.label}>
          <input
            type="checkbox"
            defaultChecked={currentFilters.isSupplier === "true"}
            onChange={(e) => updateFilter("isSupplier", e.target.checked ? "true" : "")}
          />
          {" "}Supplier products only
        </label>
      </div>

      <div className={styles.section}>
        <label className={styles.label}>Sort by</label>
        <select
          defaultValue={currentFilters.sort ?? "recent"}
          className={styles.select}
          onChange={(e) => updateFilter("sort", e.target.value)}
        >
          <option value="recent">Most recent</option>
          <option value="price_low">Price: low to high</option>
          <option value="price_high">Price: high to low</option>
          <option value="relevant">Relevance</option>
          <option value="featured">Featured first</option>
        </select>
      </div>

      <Link href={basePath} className={styles.clearLink}>
        Clear all filters
      </Link>
    </>
  );

  return (
    <>
      <button
        type="button"
        className={styles.mobileToggle}
        onClick={() => setMobileOpen(true)}
        aria-label="Open filters"
      >
        <SlidersHorizontal className={styles.toggleIcon} aria-hidden="true" />
        <span>Filters</span>
        {activeFilterCount > 0 && (
          <span className={styles.badge} aria-label={`${activeFilterCount} active filters`}>
            {activeFilterCount}
          </span>
        )}
      </button>

      <BottomSheet open={mobileOpen} onClose={() => setMobileOpen(false)} title="Filters">
        <div className={styles.sheetContent}>
          {filterPanel}
        </div>
      </BottomSheet>

      <aside className={styles.sidebar}>
        <h2 className={styles.title}>Filters</h2>
        {filterPanel}
      </aside>
    </>
  );
}

function findCategoryAttributes(tree: CategoryTreeNode[], categoryId: string): CategoryAttribute[] {
  for (const cat of tree) {
    if (cat.id === categoryId) return cat.attributes;
    for (const sub of cat.subcategories) {
      if (sub.id === categoryId) return sub.attributes;
    }
  }
  return [];
}

function parseAttributes(json?: string): Record<string, unknown> {
  if (!json) return {};
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // invalid JSON — ignore
  }
  return {};
}