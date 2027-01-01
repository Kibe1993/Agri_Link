"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios-client";
import { CommercialClassificationBadge } from "@/components/commercial-classification-badge";
import type { PostingActivity, CommercialBracketSummary } from "@/types/unified-profile.types";
import styles from "./classification-preview.module.css";

type PreviewResponse = {
  isCommercial: boolean;
  bracket: CommercialBracketSummary | null;
  tokenRate: number;
  creditCost: number;
  currency: string;
  cost: number;
  creditsAvailable: number;
  subscriptionActive: boolean;
  reason: string;
  source: string;
};

type ClassificationPreviewProps = {
  activity: PostingActivity;
  categoryId: string;
  onClassified: (data: PreviewResponse) => void;
};

export function ClassificationPreview({ activity, categoryId, onClassified }: ClassificationPreviewProps) {
  const [debouncedCategoryId, setDebouncedCategoryId] = useState(categoryId);
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => setDebouncedCategoryId(categoryId), 300);
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [categoryId]);

  const { data, isLoading, error } = useQuery<PreviewResponse>({
    queryKey: ["classification-preview", activity, debouncedCategoryId],
    queryFn: async () =>
      (
        await apiClient.post("/commercial-classification/preview", {
          activity,
          category_id: debouncedCategoryId,
          title: "",
          description: "",
        })
      ).data,
    staleTime: 5 * 60 * 1000,
    enabled: !!debouncedCategoryId,
  });

  useEffect(() => {
    if (data) onClassified(data);
  }, [data, onClassified]);

  if (isLoading) {
    return <div className={styles.loading}>Checking classification...</div>;
  }

  if (error) {
    return <div className={styles.error}>Failed to check classification</div>;
  }

  if (!data) return null;

  if (data.source === "unmapped") {
    return (
      <div className={styles.container}>
        <p className={styles.notConfigured}>
          Pricing for this category is not yet configured.
        </p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <CommercialClassificationBadge
        isCommercial={data.isCommercial}
        bracket={data.bracket}
        cost={data.cost}
        currency={data.currency}
      />
      {data.isCommercial && (
        <div className={styles.entitlements}>
          {data.subscriptionActive ? (
            <p className={styles.entitlement}>Subscription active — no additional payment</p>
          ) : data.creditCost > 0 && data.creditsAvailable >= data.creditCost ? (
            <p className={styles.entitlement}>
              You have {data.creditsAvailable} credits — this listing needs {data.creditCost}
            </p>
          ) : data.creditCost > 0 ? (
            <p className={styles.noCredits}>
              You have {data.creditsAvailable} credits, but this listing needs {data.creditCost}. Buy more to publish.
            </p>
          ) : data.creditsAvailable > 0 ? (
            <p className={styles.entitlement}>You have {data.creditsAvailable} credits</p>
          ) : (
            <p className={styles.noCredits}>No credits or active subscription</p>
          )}
        </div>
      )}
    </div>
  );
}