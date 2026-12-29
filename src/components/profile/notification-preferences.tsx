"use client";

import { useState, useCallback } from "react";
import {
  notificationTypeRegistry,
  type NotificationTypeValue,
} from "@/lib/notification-types";
import styles from "./notification-preferences.module.css";

type Preferences = Record<string, boolean>;

const NOTIFICATION_TYPES = Object.keys(notificationTypeRegistry) as NotificationTypeValue[];

export function NotificationPreferences({ username }: { username: string }) {
  const [preferences, setPreferences] = useState<Preferences>({});
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!loaded) {
    void fetchPreferences();
  }

  async function fetchPreferences() {
    setLoaded(true);
    try {
      const res = await fetch(`/api/profile/${username}/notification-preferences`);
      if (!res.ok) throw new Error("Failed to load preferences");
      const data = (await res.json()) as { preferences: Preferences };
      setPreferences(data.preferences ?? {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }

  const togglePreference = useCallback(
    async (type: NotificationTypeValue, enabled: boolean) => {
      setError(null);
      setSavingKey(type);
      const updated = { ...preferences, [type]: enabled };
      setPreferences(updated);

      try {
        const res = await fetch(`/api/profile/${username}/notification-preferences`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Failed to save");
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save");
        setPreferences(preferences);
      } finally {
        setSavingKey(null);
      }
    },
    [preferences, username],
  );

  if (loading) {
    return (
      <section className={styles.section}>
        <h2 className={styles.heading}>Notification preferences</h2>
        <p className={styles.loading}>Loading...</p>
      </section>
    );
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Notification preferences</h2>
      <p className={styles.description}>
        Choose which notifications you want to receive. Toggle off to disable a notification type.
      </p>
      {error && <div className={styles.errorBanner}>{error}</div>}
      <div className={styles.list}>
        {NOTIFICATION_TYPES.map((type) => {
          const config = notificationTypeRegistry[type];
          const isEnabled = preferences[type] !== false;
          const isSaving = savingKey === type;

          return (
            <div key={type} className={styles.row}>
              <div className={styles.rowInfo}>
                <config.icon size={18} className={styles.icon} />
                <span className={styles.label}>{config.label}</span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isEnabled}
                aria-label={config.label}
                className={`${styles.toggle} ${isEnabled ? styles.toggleOn : ""}`}
                onClick={() => togglePreference(type, !isEnabled)}
                disabled={isSaving}
              >
                <span className={styles.toggleKnob} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}