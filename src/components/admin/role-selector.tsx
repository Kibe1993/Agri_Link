"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./role-selector.module.css";

type RoleSelectorProps = {
  clerkUserId: string;
  currentRole: string | null;
};

const roleOptions: Array<{ value: string; label: string; description: string }> = [
  { value: "none", label: "No admin role", description: "Standard user with no admin access" },
  { value: "support", label: "Support", description: "Read-only access to users and listings" },
  { value: "moderator", label: "Moderator", description: "Moderation queue, reports, verification" },
  { value: "admin", label: "Admin", description: "Full platform management" },
  { value: "super_admin", label: "Super admin", description: "Full access including role management" },
];

export function RoleSelector({ clerkUserId, currentRole }: RoleSelectorProps) {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState(currentRole ?? "none");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    if (selectedRole === (currentRole ?? "none")) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/users/${clerkUserId}/role`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: selectedRole }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: "Failed" }));
        throw new Error(data.error ?? "Failed");
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  const hasChange = selectedRole !== (currentRole ?? "none");

  return (
    <div className={styles.wrapper}>
      <div className={styles.options}>
        {roleOptions.map((option) => (
          <label
            key={option.value}
            className={`${styles.option} ${selectedRole === option.value ? styles.optionSelected : ""}`}
          >
            <input
              type="radio"
              name="role"
              value={option.value}
              checked={selectedRole === option.value}
              onChange={(e) => setSelectedRole(e.target.value)}
              disabled={loading}
              className={styles.radio}
            />
            <div className={styles.optionContent}>
              <span className={styles.optionLabel}>{option.label}</span>
              <span className={styles.optionDescription}>{option.description}</span>
            </div>
          </label>
        ))}
      </div>
      {hasChange && (
        <button
          type="button"
          onClick={handleSave}
          disabled={loading}
          className={styles.saveButton}
        >
          {loading ? "Saving..." : "Save role"}
        </button>
      )}
      {error && <p className={styles.error}>{error}</p>}
    </div>
  );
}