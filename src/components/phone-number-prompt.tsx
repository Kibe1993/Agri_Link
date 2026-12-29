"use client";

import { useState, useEffect, useCallback } from "react";
import { Phone, Check, Loader2 } from "lucide-react";
import styles from "./phone-number-prompt.module.css";

type PhoneNumberPromptProps = {
  /** Called after the phone number is saved to the profile. Receives the
   *  saved number so the caller can pass it directly to the retry request. */
  onSaved: (phoneNumber: string) => void;
  /** Optional: listing ID for context (not currently used but available for future analytics). */
  listingId?: string;
};

type ProfilePhoneData = {
  phone_number: string | null;
  whatsapp_number: string | null;
  alternative_contact_number: string | null;
};

/**
 * Inline phone number prompt shown when a publish fails because the user's
 * profile has no phone number for M-Pesa payment.
 *
 * Fetches saved phone numbers from the profile and offers them as quick-pick
 * options, plus a manual entry field. On save, PATCHes /api/profile/me and
 * calls onSaved() so the parent can retry the publish.
 */
export function PhoneNumberPrompt({ onSaved }: PhoneNumberPromptProps) {
  const [savedNumbers, setSavedNumbers] = useState<string[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [selectedNumber, setSelectedNumber] = useState<string | null>(null);
  const [manualNumber, setManualNumber] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch saved phone numbers from the profile
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/profile/me");
        if (!res.ok) return;
        const data = (await res.json()) as {
          profile?: ProfilePhoneData & Record<string, unknown>;
        };
        const p = data.profile;
        if (!p) return;

        const numbers: string[] = [];
        if (p.phone_number) numbers.push(p.phone_number);
        if (p.whatsapp_number && !numbers.includes(p.whatsapp_number)) {
          numbers.push(p.whatsapp_number);
        }
        if (
          p.alternative_contact_number &&
          !numbers.includes(p.alternative_contact_number)
        ) {
          numbers.push(p.alternative_contact_number);
        }
        setSavedNumbers(numbers);
        if (numbers.length > 0 && numbers[0]) {
          setSelectedNumber(numbers[0]);
        }
      } catch {
        // Non-fatal — user can still enter manually
      } finally {
        setLoadingProfile(false);
      }
    })();
  }, []);

  const handleSave = useCallback(async () => {
    const phone = selectedNumber ?? manualNumber.trim();
    if (!phone || phone.length < 10) {
      setError("Enter a valid phone number (at least 10 digits).");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/profile/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone_number: phone }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? "Failed to save phone number");
      }
      onSaved(phone);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }, [selectedNumber, manualNumber, onSaved]);

  return (
    <div className={styles.prompt}>
      <div className={styles.header}>
        <Phone className={styles.icon} aria-hidden="true" />
        <div>
          <h3 className={styles.title}>Add a phone number for M-Pesa</h3>
          <p className={styles.subtitle}>
            Choose a saved number or enter a new one. You&apos;ll receive an M-Pesa prompt on this number.
          </p>
        </div>
      </div>

      {loadingProfile ? (
        <div className={styles.loading}>
          <Loader2 className={styles.spinner} aria-hidden="true" />
          <span>Loading your saved numbers…</span>
        </div>
      ) : (
        <>
          {savedNumbers.length > 0 && (
            <div className={styles.savedNumbers}>
              <p className={styles.label}>Saved numbers</p>
              <div className={styles.numberChips}>
                {savedNumbers.map((num) => (
                  <button
                    key={num}
                    type="button"
                    className={
                      selectedNumber === num
                        ? `${styles.chip} ${styles.chipActive}`
                        : styles.chip
                    }
                    onClick={() => {
                      setSelectedNumber(num);
                      setManualNumber("");
                    }}
                  >
                    {selectedNumber === num && (
                      <Check className={styles.checkIcon} aria-hidden="true" />
                    )}
                    {num}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className={styles.manualEntry}>
            <p className={styles.label}>
              {savedNumbers.length > 0 ? "Or enter a new number" : "Enter your phone number"}
            </p>
            <input
              type="tel"
              className={styles.input}
              placeholder="e.g. 254712345678"
              value={manualNumber}
              onChange={(e) => {
                setManualNumber(e.target.value);
                setSelectedNumber(null);
              }}
              disabled={saving}
            />
          </div>

          {error && <p className={styles.error}>{error}</p>}

          <button
            type="button"
            className={styles.saveButton}
            onClick={handleSave}
            disabled={saving || (!selectedNumber && !manualNumber.trim())}
          >
            {saving ? (
              <>
                <Loader2 className={styles.spinner} aria-hidden="true" />
                Saving…
              </>
            ) : (
              "Save & Continue"
            )}
          </button>
        </>
      )}
    </div>
  );
}