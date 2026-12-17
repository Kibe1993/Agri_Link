"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle } from "lucide-react";
import type { ActivityWorkflow } from "@/types/unified-profile.types";
import type { CategoryTreeNode } from "@/types/category.types";
import { MinimalPostForm, type FormValues } from "@/components/minimal-post-form";
import { MediaUploader } from "@/components/media-uploader";
import { Button } from "@/components/ui/button";
import { ClassificationPreview } from "@/components/classification-preview";
import { PaymentConfirmation } from "@/components/payment-confirmation";
import { ProgressiveInfoCollector } from "@/components/progressive-info-collector";
import { CommercialClassificationBadge } from "@/components/commercial-classification-badge";
import styles from "./activity-workflow-renderer.module.css";

type ClassificationPreviewData = {
  isCommercial: boolean;
  bracket: { id: string; name: string; display_name: string } | null;
  tokenRate: number;
  currency: string;
  cost: number;
  creditsAvailable: number;
  subscriptionActive: boolean;
  source: string;
};

type ActivityWorkflowRendererProps = {
  workflow: ActivityWorkflow;
  categories: CategoryTreeNode[];
};

export function ActivityWorkflowRenderer({ workflow, categories }: ActivityWorkflowRendererProps) {
  const router = useRouter();
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [classification, setClassification] = useState<ClassificationPreviewData | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdListingId, setCreatedListingId] = useState<string | null>(null);

  const handleCategoryChange = useCallback((categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    setClassification(null);
  }, []);

  const handleClassification = useCallback((data: ClassificationPreviewData) => {
    setClassification(data);
  }, []);

  async function handleSubmit(values: FormValues) {
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/posts/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          activity: workflow.activity,
        }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create post");
      }
      const data = (await response.json()) as { listing: { id: string } };
      setCreatedListingId(data.listing.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  const showProgressiveInfo =
    workflow.verificationRequirements.length > 0 || workflow.allowsOrganisation;

  const handleFinish = useCallback(() => {
    router.push("/dashboard/seller");
  }, [router]);

  if (createdListingId) {
    return (
      <div className={styles.container}>
        <div className={styles.successScreen}>
          <CheckCircle className={styles.successIcon} aria-hidden="true" />
          <h2 className={styles.successTitle}>Post created successfully!</h2>
          <p className={styles.successMessage}>
            Add photos, videos, or documents to make your listing stand out. Buyers are more likely to contact sellers with media.
          </p>
          <MediaUploader entityType="listing" entityId={createdListingId} />
          <div className={styles.successActions}>
            <Button variant="primary" size="md" onClick={handleFinish}>
              Finish
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>{workflow.label}</h1>
        <p className={styles.description}>{workflow.description}</p>
      </header>

      {showProgressiveInfo && (
        <ProgressiveInfoCollector activity={workflow.activity} />
      )}

      <MinimalPostForm
        workflow={workflow}
        categories={categories}
        onCategoryChange={handleCategoryChange}
        onSubmit={handleSubmit}
        submitting={submitting}
      />

      {selectedCategoryId && (
        <ClassificationPreview
          activity={workflow.activity}
          categoryId={selectedCategoryId}
          onClassified={handleClassification}
        />
      )}

      {classification && classification.isCommercial && (
        <>
          <div className={styles.badgeRow}>
            <CommercialClassificationBadge
              isCommercial={classification.isCommercial}
              bracket={classification.bracket as never}
              cost={classification.cost}
              currency={classification.currency}
            />
          </div>
          <PaymentConfirmation
            cost={classification.cost}
            currency={classification.currency}
            creditsAvailable={classification.creditsAvailable}
            subscriptionActive={classification.subscriptionActive}
            disabled={submitting}
          />
        </>
      )}

      {classification && !classification.isCommercial && (
        <div className={styles.badgeRow}>
          <CommercialClassificationBadge isCommercial={false} />
          <p className={styles.freeNote}>No payment required — this is a community post.</p>
        </div>
      )}

      {error && <div className={styles.error}>{error}</div>}
    </div>
  );
}