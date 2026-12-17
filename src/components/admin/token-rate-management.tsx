"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Pencil } from "lucide-react";
import type { BracketTokenRate, CommercialBracketName, PostingActivity } from "@/types/unified-profile.types";
import styles from "./token-rate-management.module.css";

type TokenRateWithBracket = BracketTokenRate & {
  bracket_display_name: string;
  bracket_name: CommercialBracketName;
};

type TokenRateManagementProps = {
  rates: TokenRateWithBracket[];
};

const ACTIVITY_LABELS: Record<PostingActivity, string> = {
  sell_produce: "Sell produce",
  sell_livestock: "Sell livestock",
  advertise_inputs: "Advertise inputs",
  advertise_equipment: "Advertise equipment",
  offer_service: "Offer service",
  publish_institutional_offering: "Publish institutional offering",
  start_discussion: "Start discussion",
  other: "Other",
};

export function TokenRateManagement({ rates }: TokenRateManagementProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRate, setEditRate] = useState("");
  const [editCurrency, setEditCurrency] = useState("KES");
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  function startEdit(rate: TokenRateWithBracket) {
    setEditingId(rate.id);
    setEditRate(String(rate.token_rate));
    setEditCurrency(rate.currency);
    setEditError(null);
  }

  async function handleSave(bracketId: string) {
    const numRate = Number(editRate);
    if (Number.isNaN(numRate) || numRate < 0) {
      setEditError("Token rate must be a non-negative number");
      return;
    }
    setEditLoading(true);
    setEditError(null);
    try {
      const editing = rates.find((r) => r.id === editingId);
      const res = await fetch(`/api/pricing-brackets/${bracketId}/rates`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activity: editing?.activity,
          token_rate: numRate,
          currency: editCurrency,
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

  async function handleToggleActive(rate: TokenRateWithBracket) {
    const res = await fetch(`/api/pricing-brackets/${rate.bracket_id}/rates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        activity: rate.activity,
        token_rate: rate.token_rate,
        currency: rate.currency,
      }),
    });
    if (res.ok) router.refresh();
  }

  return (
    <div className={styles.management}>
      <div className={styles.warning}>
        <strong>Warning:</strong> Changes apply to future listings only. Historical pricing snapshots are preserved.
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Bracket</th>
              <th>Activity</th>
              <th>Token rate</th>
              <th>Currency</th>
              <th>Active</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rates.map((rate) => (
              <tr key={rate.id}>
                <td>{rate.bracket_display_name}</td>
                <td>{ACTIVITY_LABELS[rate.activity] ?? rate.activity}</td>
                {editingId === rate.id ? (
                  <>
                    <td>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={editRate}
                        onChange={(e) => setEditRate(e.target.value)}
                        className={styles.input}
                        autoFocus
                      />
                    </td>
                    <td>
                      <input
                        type="text"
                        value={editCurrency}
                        onChange={(e) => setEditCurrency(e.target.value)}
                        className={styles.input}
                        maxLength={10}
                      />
                    </td>
                    <td>{rate.is_active ? "Yes" : "No"}</td>
                    <td>
                      <div className={styles.actionButtons}>
                        <button type="button" onClick={() => handleSave(rate.bracket_id)} disabled={editLoading} className={styles.iconButton}>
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
                    <td className={styles.rateValue}>{rate.token_rate}</td>
                    <td>{rate.currency}</td>
                    <td>{rate.is_active ? "Yes" : "No"}</td>
                    <td>
                      <div className={styles.actionButtons}>
                        <button type="button" onClick={() => startEdit(rate)} className={styles.iconButton} title="Edit rate">
                          <Pencil className={styles.icon} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(rate)}
                          className={styles.secondaryButton}
                        >
                          {rate.is_active ? "Deactivate" : "Activate"}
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
      {rates.length === 0 && <p className={styles.empty}>No token rates configured. Set rates from the pricing brackets page.</p>}
    </div>
  );
}