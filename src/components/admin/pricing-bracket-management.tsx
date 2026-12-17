"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Check, X, Pencil } from "lucide-react";
import type { CommercialBracket, CommercialBracketName, PostingActivity } from "@/types/unified-profile.types";
import styles from "./pricing-bracket-management.module.css";

type PricingBracketManagementProps = {
  brackets: CommercialBracket[];
};

const BRACKET_NAME_OPTIONS: { value: CommercialBracketName; label: string }[] = [
  { value: "farmer_producer", label: "Farmer / Producer" },
  { value: "supplier_dealer", label: "Supplier / Dealer" },
  { value: "service_provider", label: "Service Provider" },
  { value: "institution_financial", label: "Institution / Financial" },
];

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

export function PricingBracketManagement({ brackets }: PricingBracketManagementProps) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "farmer_producer" as CommercialBracketName, display_name: "", description: "" });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ display_name: "", description: "", is_active: true });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [tokenRateBracketId, setTokenRateBracketId] = useState<string | null>(null);
  const [tokenRateForm, setTokenRateForm] = useState<{ activity: PostingActivity; token_rate: string; currency: string }>({ activity: "sell_produce", token_rate: "", currency: "KES" });
  const [tokenRateLoading, setTokenRateLoading] = useState(false);
  const [tokenRateError, setTokenRateError] = useState<string | null>(null);

  async function handleCreate() {
    if (!createForm.display_name.trim()) {
      setCreateError("Display name is required");
      return;
    }
    setCreateLoading(true);
    setCreateError(null);
    try {
      const res = await fetch("/api/pricing-brackets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createForm.name,
          display_name: createForm.display_name.trim(),
          description: createForm.description.trim() || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      setShowCreate(false);
      setCreateForm({ name: "farmer_producer", display_name: "", description: "" });
      router.refresh();
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : "Failed");
    } finally {
      setCreateLoading(false);
    }
  }

  function startEdit(bracket: CommercialBracket) {
    setEditingId(bracket.id);
    setEditForm({ display_name: bracket.display_name, description: bracket.description ?? "", is_active: bracket.is_active });
    setEditError(null);
  }

  async function handleSaveEdit(id: string) {
    setEditLoading(true);
    setEditError(null);
    try {
      const res = await fetch(`/api/pricing-brackets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          display_name: editForm.display_name.trim(),
          description: editForm.description.trim() || null,
          is_active: editForm.is_active,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      setEditingId(null);
      router.refresh();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Failed");
    } finally {
      setEditLoading(false);
    }
  }

  async function handleSetTokenRate(bracketId: string) {
    const rate = Number(tokenRateForm.token_rate);
    if (Number.isNaN(rate) || rate < 0) {
      setTokenRateError("Token rate must be a non-negative number");
      return;
    }
    setTokenRateLoading(true);
    setTokenRateError(null);
    try {
      const res = await fetch(`/api/pricing-brackets/${bracketId}/rates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activity: tokenRateForm.activity,
          token_rate: rate,
          currency: tokenRateForm.currency,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      setTokenRateBracketId(null);
      setTokenRateForm({ activity: "sell_produce", token_rate: "", currency: "KES" });
      router.refresh();
    } catch (err) {
      setTokenRateError(err instanceof Error ? err.message : "Failed");
    } finally {
      setTokenRateLoading(false);
    }
  }

  return (
    <div className={styles.management}>
      <div className={styles.header}>
        <button
          type="button"
          onClick={() => setShowCreate(!showCreate)}
          className={styles.primaryButton}
        >
          <Plus className={styles.icon} />
          Create bracket
        </button>
      </div>

      {showCreate && (
        <div className={styles.form}>
          <div className={styles.formRow}>
            <label className={styles.label}>Bracket name</label>
            <select
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value as CommercialBracketName })}
              className={styles.select}
            >
              {BRACKET_NAME_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className={styles.formRow}>
            <label className={styles.label}>Display name</label>
            <input
              type="text"
              value={createForm.display_name}
              onChange={(e) => setCreateForm({ ...createForm, display_name: e.target.value })}
              className={styles.input}
              maxLength={100}
            />
          </div>
          <div className={styles.formRow}>
            <label className={styles.label}>Description</label>
            <textarea
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              className={styles.textarea}
              maxLength={500}
            />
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

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Name</th>
              <th>Display name</th>
              <th>Description</th>
              <th>Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {brackets.map((bracket) => (
              <tr key={bracket.id}>
                <td className={styles.key}>{bracket.name}</td>
                {editingId === bracket.id ? (
                  <>
                    <td>
                      <input
                        type="text"
                        value={editForm.display_name}
                        onChange={(e) => setEditForm({ ...editForm, display_name: e.target.value })}
                        className={styles.input}
                        maxLength={100}
                      />
                    </td>
                    <td>
                      <textarea
                        value={editForm.description}
                        onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                        className={styles.textarea}
                        maxLength={500}
                      />
                    </td>
                    <td>
                      <label className={styles.checkboxLabel}>
                        <input
                          type="checkbox"
                          checked={editForm.is_active}
                          onChange={(e) => setEditForm({ ...editForm, is_active: e.target.checked })}
                        />
                        Active
                      </label>
                    </td>
                    <td>
                      <div className={styles.actionButtons}>
                        <button type="button" onClick={() => handleSaveEdit(bracket.id)} disabled={editLoading} className={styles.iconButton}>
                          <Check className={styles.icon} />
                        </button>
                        <button type="button" onClick={() => setEditingId(null)} className={styles.iconButton}>
                          <X className={styles.icon} />
                        </button>
                      </div>
                      {editError && <p className={styles.error}>{editError}</p>}
                    </td>
                  </>
                ) : (
                  <>
                    <td>{bracket.display_name}</td>
                    <td>{bracket.description ?? "—"}</td>
                    <td>{bracket.is_active ? "Yes" : "No"}</td>
                    <td>
                      <div className={styles.actionButtons}>
                        <button type="button" onClick={() => startEdit(bracket)} className={styles.iconButton} title="Edit">
                          <Pencil className={styles.icon} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTokenRateBracketId(bracket.id);
                            setTokenRateError(null);
                          }}
                          className={styles.secondaryButton}
                        >
                          Set token rate
                        </button>
                      </div>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {tokenRateBracketId && (
        <div className={styles.tokenRateForm}>
          <h3 className={styles.formTitle}>
            Set token rate for: {brackets.find((b) => b.id === tokenRateBracketId)?.display_name ?? "bracket"}
          </h3>
          <div className={styles.formRow}>
            <label className={styles.label}>Activity</label>
            <select
              value={tokenRateForm.activity}
              onChange={(e) => setTokenRateForm({ ...tokenRateForm, activity: e.target.value as PostingActivity })}
              className={styles.select}
            >
              {ACTIVITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          <div className={styles.formRow}>
            <label className={styles.label}>Token rate</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={tokenRateForm.token_rate}
              onChange={(e) => setTokenRateForm({ ...tokenRateForm, token_rate: e.target.value })}
              className={styles.input}
            />
          </div>
          <div className={styles.formRow}>
            <label className={styles.label}>Currency</label>
            <input
              type="text"
              value={tokenRateForm.currency}
              onChange={(e) => setTokenRateForm({ ...tokenRateForm, currency: e.target.value })}
              className={styles.input}
              maxLength={10}
            />
          </div>
          {tokenRateError && <p className={styles.error}>{tokenRateError}</p>}
          <div className={styles.formActions}>
            <button type="button" onClick={() => handleSetTokenRate(tokenRateBracketId)} disabled={tokenRateLoading} className={styles.primaryButton}>
              <Check className={styles.icon} />
              Save rate
            </button>
            <button type="button" onClick={() => setTokenRateBracketId(null)} className={styles.secondaryButton}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}