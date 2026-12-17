"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check } from "lucide-react";
import type { CommercialBracket, PostingActivity } from "@/types/unified-profile.types";
import type { CategoryBracketMapping } from "@/types/unified-profile.types";
import styles from "./category-mapping-management.module.css";

type CategoryOption = { id: string; name: string };

type CategoryMappingManagementProps = {
  mappings: CategoryBracketMapping[];
  brackets: CommercialBracket[];
  categories: CategoryOption[];
};

const ACTIVITY_OPTIONS: { value: PostingActivity; label: string }[] = [
  { value: "sell_produce", label: "Sell produce" },
  { value: "sell_livestock", label: "Sell livestock" },
  { value: "advertise_inputs", label: "Advertise inputs" },
  { value: "advertise_equipment", label: "Advertise equipment" },
  { value: "offer_service", label: "Offer service" },
  { value: "publish_institutional_offering", label: "Publish institutional offering" },
  { value: "start_discussion", label: "Start discussion" },
  { value: "other", label: "Other" },
];

function activityLabel(activity: PostingActivity): string {
  return ACTIVITY_OPTIONS.find((o) => o.value === activity)?.label ?? activity;
}

export function CategoryMappingManagement({ mappings, brackets, categories }: CategoryMappingManagementProps) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ category_id: "", bracket_id: "", activity: "sell_produce" as PostingActivity });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState("");
  const [filterBracket, setFilterBracket] = useState("");
  const [filterActivity, setFilterActivity] = useState("");
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const filtered = mappings.filter((m) => {
    if (filterCategory && m.category_id !== filterCategory) return false;
    if (filterBracket && m.bracket_id !== filterBracket) return false;
    if (filterActivity && m.activity !== filterActivity) return false;
    return true;
  });

  async function handleCreate() {
    if (!createForm.category_id || !createForm.bracket_id) {
      setCreateError("Category and bracket are required");
      return;
    }
    setCreateLoading(true);
    setCreateError(null);
    try {
      const res = await fetch("/api/category-mappings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(createForm),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      setShowCreate(false);
      setCreateForm({ category_id: "", bracket_id: "", activity: "sell_produce" });
      router.refresh();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed");
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleDeactivate(id: string) {
    setDeactivatingId(id);
    try {
      const res = await fetch(`/api/category-mappings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: false }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      router.refresh();
    } catch {
      setDeactivatingId(null);
    } finally {
      setDeactivatingId(null);
    }
  }

  return (
    <div className={styles.management}>
      <div className={styles.header}>
        <button type="button" onClick={() => setShowCreate(!showCreate)} className={styles.primaryButton}>
          <Plus className={styles.icon} />
          Create mapping
        </button>
      </div>

      {showCreate && (
        <div className={styles.form}>
          <div className={styles.formRow}>
            <label className={styles.label}>Category</label>
            <select
              value={createForm.category_id}
              onChange={(e) => setCreateForm({ ...createForm, category_id: e.target.value })}
              className={styles.select}
            >
              <option value="">Select category…</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.formRow}>
            <label className={styles.label}>Bracket</label>
            <select
              value={createForm.bracket_id}
              onChange={(e) => setCreateForm({ ...createForm, bracket_id: e.target.value })}
              className={styles.select}
            >
              <option value="">Select bracket…</option>
              {brackets.map((b) => (
                <option key={b.id} value={b.id}>{b.display_name}</option>
              ))}
            </select>
          </div>
          <div className={styles.formRow}>
            <label className={styles.label}>Activity</label>
            <select
              value={createForm.activity}
              onChange={(e) => setCreateForm({ ...createForm, activity: e.target.value as PostingActivity })}
              className={styles.select}
            >
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          {createError && <p className={styles.error}>{createError}</p>}
          <div className={styles.formActions}>
            <button type="button" onClick={handleCreate} disabled={createLoading} className={styles.primaryButton}>
              <Check className={styles.icon} />
              Save
            </button>
            <button type="button" onClick={() => setShowCreate(false)} className={styles.secondaryButton}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className={styles.filters}>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className={styles.select}>
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
        <select value={filterBracket} onChange={(e) => setFilterBracket(e.target.value)} className={styles.select}>
          <option value="">All brackets</option>
          {brackets.map((b) => (
            <option key={b.id} value={b.id}>{b.display_name}</option>
          ))}
        </select>
        <select value={filterActivity} onChange={(e) => setFilterActivity(e.target.value)} className={styles.select}>
          <option value="">All activities</option>
          {ACTIVITY_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Category</th>
              <th>Bracket</th>
              <th>Activity</th>
              <th>Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => {
              const cat = categories.find((c) => c.id === m.category_id);
              const bracket = brackets.find((b) => b.id === m.bracket_id);
              return (
                <tr key={m.id}>
                  <td>{cat?.name ?? m.category_id}</td>
                  <td>{bracket?.display_name ?? m.bracket_id}</td>
                  <td>{activityLabel(m.activity)}</td>
                  <td>{m.is_active ? "Yes" : "No"}</td>
                  <td>
                    {m.is_active && (
                      <button
                        type="button"
                        onClick={() => handleDeactivate(m.id)}
                        disabled={deactivatingId === m.id}
                        className={styles.dangerButton}
                      >
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {filtered.length === 0 && <p className={styles.empty}>No mappings match the current filters.</p>}
    </div>
  );
}