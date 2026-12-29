"use client";

import { useEffect, useRef, useCallback } from "react";

/**
 * Generic form draft persistence hook using localStorage.
 *
 * Autosaves form values (debounced 2s) so that in-progress work is not
 * lost when the user navigates away or the page is refreshed.
 * On successful submit, call `clearDraft()` to remove the stored draft.
 *
 * @param key  Unique localStorage key for this form's draft
 */
export function useFormDraft<T>(key: string) {
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveDraft = useCallback(
    (values: T) => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
      saveTimer.current = setTimeout(() => {
        try {
          const payload = {
            values,
            savedAt: new Date().toISOString(),
          };
          localStorage.setItem(key, JSON.stringify(payload));
        } catch {
          // localStorage write failed — non-fatal
        }
      }, 2000);
    },
    [key],
  );

  const loadDraft = useCallback((): T | null => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { values: T; savedAt: string };
      if (!parsed || !parsed.values || !parsed.savedAt) return null;
      return parsed.values;
    } catch {
      return null;
    }
  }, [key]);

  const clearDraft = useCallback(() => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    try {
      localStorage.removeItem(key);
    } catch {
      // Non-fatal
    }
  }, [key]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, []);

  return { saveDraft, loadDraft, clearDraft };
}