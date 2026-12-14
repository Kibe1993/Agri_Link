"use client";

import { useState, useEffect } from "react";
import type { Database } from "@/types/database.types";
import styles from "./category-relationship-manager.module.css";

type CategoryRelationship = Database["public"]["Tables"]["category_relationship"]["Row"];
type Category = { id: string; name: string; slug: string };

type Props = {
  relationships: CategoryRelationship[];
  categories: Category[];
};

export function CategoryRelationshipManager({ relationships, categories }: Props) {
  const [rels, setRels] = useState<CategoryRelationship[]>(relationships);
  const [showForm, setShowForm] = useState(false);
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [relType, setRelType] = useState<"directional" | "bidirectional">("bidirectional");
  const [label, setLabel] = useState("Related products you might need");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setError(null);
  }, [showForm, sourceId, targetId, relType, label]);

  async function handleCreate() {
    if (!sourceId || !targetId || sourceId === targetId) {
      setError("Select different source and target categories");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/category-relationships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source_category_id: sourceId,
          target_category_id: targetId,
          relationship_type: relType,
          display_label: label,
          sort_order: 0,
        }),
      });
      if (!res.ok) throw new Error("Failed to create");
      const data = await res.json();
      setRels((prev) => [...prev, data.data]);
      setShowForm(false);
      setSourceId("");
      setTargetId("");
    } catch {
      setError("Failed to create relationship");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(id: string, currentActive: boolean) {
    const res = await fetch(`/api/admin/category-relationships/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !currentActive }),
    });
    if (res.ok) {
      setRels((prev) =>
        prev.map((r) => (r.id === id ? { ...r, is_active: !currentActive } : r)),
      );
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/admin/category-relationships/${id}`, { method: "DELETE" });
    if (res.ok) {
      setRels((prev) => prev.filter((r) => r.id !== id));
    }
  }

  const catName = (id: string) => categories.find((c) => c.id === id)?.name ?? id;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.addButton}
          onClick={() => setShowForm((s) => !s)}
        >
          {showForm ? "Cancel" : "Add relationship"}
        </button>
      </div>

      {showForm && (
        <div className={styles.form}>
          <div className={styles.formRow}>
            <label htmlFor="source-cat">Source category</label>
            <select
              id="source-cat"
              value={sourceId}
              onChange={(e) => setSourceId(e.target.value)}
              className={styles.select}
            >
              <option value="">Select...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.formRow}>
            <label htmlFor="target-cat">Target category</label>
            <select
              id="target-cat"
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className={styles.select}
            >
              <option value="">Select...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.formRow}>
            <label htmlFor="rel-type">Relationship type</label>
            <select
              id="rel-type"
              value={relType}
              onChange={(e) => setRelType(e.target.value as "directional" | "bidirectional")}
              className={styles.select}
            >
              <option value="bidirectional">Bidirectional</option>
              <option value="directional">Directional</option>
            </select>
          </div>
          <div className={styles.formRow}>
            <label htmlFor="label">Display label</label>
            <input
              id="label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className={styles.input}
            />
          </div>
          {error && <p className={styles.error}>{error}</p>}
          <button
            type="button"
            className={styles.saveButton}
            onClick={handleCreate}
            disabled={saving}
          >
            {saving ? "Saving..." : "Create"}
          </button>
        </div>
      )}

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Source</th>
              <th>Target</th>
              <th>Type</th>
              <th>Label</th>
              <th>Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rels.map((rel) => (
              <tr key={rel.id}>
                <td>{catName(rel.source_category_id)}</td>
                <td>{catName(rel.target_category_id)}</td>
                <td>{rel.relationship_type}</td>
                <td>{rel.display_label}</td>
                <td>
                  <button
                    type="button"
                    className={rel.is_active ? styles.activeBadge : styles.inactiveBadge}
                    onClick={() => handleToggleActive(rel.id, rel.is_active)}
                  >
                    {rel.is_active ? "Active" : "Inactive"}
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={() => handleDelete(rel.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}