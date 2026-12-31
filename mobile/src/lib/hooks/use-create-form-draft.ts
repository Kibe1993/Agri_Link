import { useEffect, useRef, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { WizardFormValues } from "@/schemas/create-listing.schema";
import type { ListingType } from "@/types/category.types";

const DRAFT_KEY = "agrilink:create-form-draft";

export type CreateFormDraft = {
  values: WizardFormValues;
  step: number;
  categoryType: ListingType;
  selectedCounty: string | null;
  draftId: string | null;
  savedAt: string; // ISO timestamp
};

/**
 * Persists the create-listing form state to AsyncStorage so that in-progress
 * work is not lost when the app is killed, the user navigates away, or
 * connectivity drops mid-form.
 *
 * Saves are debounced (1.5s) to avoid excessive writes on every keystroke.
 * On successful submit, call `clearDraft()` to remove the stored draft.
 */
export function useCreateFormDraft() {
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveDraft = useCallback(
    (draft: Omit<CreateFormDraft, "savedAt">) => {
      // Debounce: clear any pending save and schedule a new one
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
      saveTimer.current = setTimeout(async () => {
        try {
          const payload: CreateFormDraft = {
            ...draft,
            savedAt: new Date().toISOString(),
          };
          await AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
        } catch {
          // AsyncStorage write failed — non-fatal, draft is best-effort
        }
      }, 1500);
    },
    [],
  );

  const loadDraft = useCallback(async (): Promise<CreateFormDraft | null> => {
    try {
      const raw = await AsyncStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CreateFormDraft;
      // Basic shape validation
      if (
        !parsed ||
        typeof parsed !== "object" ||
        typeof parsed.step !== "number" ||
        !parsed.values ||
        !parsed.savedAt
      ) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }, []);

  const clearDraft = useCallback(async (): Promise<void> => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    try {
      await AsyncStorage.removeItem(DRAFT_KEY);
    } catch {
      // Non-fatal
    }
  }, []);

  // Clean up pending timer on unmount
  useEffect(() => {
    return () => {
      if (saveTimer.current) {
        clearTimeout(saveTimer.current);
      }
    };
  }, []);

  return { saveDraft, loadDraft, clearDraft };
}