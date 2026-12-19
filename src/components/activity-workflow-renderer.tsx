"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Loader2 } from "lucide-react";
import type { ActivityWorkflow, CommercialBracketSummary } from "@/types/unified-profile.types";
import type { CategoryTreeNode } from "@/types/category.types";
import { MinimalPostForm, type FormValues } from "@/components/minimal-post-form";
import { MediaUploader } from "@/components/media-uploader";
import { ListingFilePicker, type SelectedFile } from "@/components/listing-file-picker";
import { uploadListingMedia } from "@/lib/listing-media-upload";
import { Button } from "@/components/ui/button";
import { ClassificationPreview } from "@/components/classification-preview";
import { PaymentConfirmation } from "@/components/payment-confirmation";
import { ProgressiveInfoCollector } from "@/components/progressive-info-collector";
import { CommercialClassificationBadge } from "@/components/commercial-classification-badge";
import styles from "./activity-workflow-renderer.module.css";

type ClassificationPreviewData = {
  isCommercial: boolean;
  bracket: CommercialBracketSummary | null;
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
  const [selectedFiles, setSelectedFiles] = useState<SelectedFile[]>([]);
  const [mediaUploading, setMediaUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ fileName: string; percent: number; status: "uploading" | "done" | "error" }[]>([]);
  const [uploadSummary, setUploadSummary] = useState<{ success: number; failed: number } | null>(null);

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
      const payload = { ...values, activity: workflow.activity };
      console.info("[create-post] Submitting to /api/posts/create", {
        activity: payload.activity,
        title: payload.title,
        category_id: payload.category_id,
        price: payload.price,
        price_unit: payload.price_unit,
        quantity_available: payload.quantity_available,
        quantity_unit: payload.quantity_unit,
        location_id: payload.location_id,
        locality: payload.locality,
        description: payload.description,
        media_file_count: selectedFiles.length,
        media_files: selectedFiles.map((f) => ({ name: f.file.name, type: f.file.type, size: f.file.size, mediaType: f.mediaType })),
        payload_keys: Object.keys(payload),
      });

      const response = await fetch("/api/posts/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        console.error("[create-post] API returned error", { status: response.status, data });
        throw new Error(data.error ?? "Failed to create post");
      }
      const data = (await response.json()) as { listing: { id: string }; paymentRequired: boolean };
      const listingId = data.listing.id;
      console.info("[create-post] Post created", { listingId, paymentRequired: data.paymentRequired });

      let uploadHadFailures = false;
      if (selectedFiles.length > 0) {
        setMediaUploading(true);
        setUploadSummary(null);
        setUploadProgress(selectedFiles.map((f) => ({ fileName: f.file.name, percent: 0, status: "uploading" as const })));
        try {
          const result = await uploadListingMedia(listingId, selectedFiles, (progress) => {
            setUploadProgress(progress.map((p) => ({ fileName: p.fileName, percent: p.percent, status: p.status })));
          });
          setUploadSummary(result);
          uploadHadFailures = result.failed > 0;
        } catch (uploadError) {
          console.error("[activity-workflow] Media upload failed —", uploadError);
          setUploadSummary({ success: 0, failed: selectedFiles.length });
          uploadHadFailures = true;
        }
        setMediaUploading(false);
      }

      if (!data.paymentRequired && !uploadHadFailures) {
        console.info("[activity-workflow] Auto-publishing listing", { listingId, reason: "no payment required and media upload OK" });
        await fetch(`/api/listings/${listingId}/publish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }).catch((err) => console.error("[activity-workflow] Auto-publish failed —", err));
      } else if (uploadHadFailures) {
        console.warn("[activity-workflow] Skipping auto-publish because media upload failed", { listingId });
      }

      setCreatedListingId(listingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  const showProgressiveInfo =
    workflow.verificationRequirements.length > 0 || workflow.allowsOrganisation;

  const handleFinish = useCallback(() => {
    router.push("/profile");
  }, [router]);

  if (createdListingId) {
    return (
      <div className={styles.container}>
        <div className={styles.successScreen}>
          <CheckCircle className={styles.successIcon} aria-hidden="true" />
          <h2 className={styles.successTitle}>Post created successfully!</h2>
          {mediaUploading ? (
            <>
              <p className={styles.successMessage}>Uploading your media files...</p>
              <div className={styles.uploadProgressList}>
                {uploadProgress.map((p, i) => (
                  <div key={i} className={styles.uploadProgressItem}>
                    <span className={styles.uploadFileName}>{p.fileName}</span>
                    {p.status === "done" ? (
                      <CheckCircle className={styles.uploadDoneIcon} aria-hidden="true" />
                    ) : p.status === "error" ? (
                      <span className={styles.uploadErrorText}>Failed</span>
                    ) : (
                      <span className={styles.uploadPercent}>{p.percent}%</span>
                    )}
                  </div>
                ))}
              </div>
              <Loader2 className={styles.spinner} aria-hidden="true" />
            </>
          ) : (
            <>
              {uploadSummary && uploadSummary.failed > 0 && (
                <div className={styles.uploadErrorBanner} role="alert">
                  {uploadSummary.failed === selectedFiles.length
                    ? `All ${uploadSummary.failed} file(s) failed to upload. You can retry below.`
                    : `${uploadSummary.failed} of ${selectedFiles.length} file(s) failed to upload. ${uploadSummary.success} succeeded.`}
                </div>
              )}
              <p className={styles.successMessage}>
                {uploadSummary && uploadSummary.failed > 0
                  ? uploadSummary.failed === selectedFiles.length
                    ? "Your post was created, but no files were uploaded. You can try adding media below."
                    : "Some files were uploaded. You can add more or retry failed uploads below."
                  : selectedFiles.length > 0
                    ? "Your files have been uploaded. You can add more media below."
                    : "Add photos, videos, or documents to make your listing stand out. Buyers are more likely to contact sellers with media."}
              </p>
              <MediaUploader entityType="listing" entityId={createdListingId} />
              <div className={styles.successActions}>
                <Button variant="primary" size="md" onClick={handleFinish}>
                  Finish
                </Button>
              </div>
            </>
          )}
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
        beforeSubmit={
          <>
            <ListingFilePicker files={selectedFiles} onChange={setSelectedFiles} disabled={submitting || mediaUploading} />
            {mediaUploading && (
              <div className={styles.formUploadProgress} role="status" aria-live="polite">
                <div className={styles.formUploadHeader}>
                  <Loader2 className={styles.spinner} aria-hidden="true" />
                  Uploading media files...
                </div>
                {uploadProgress.map((p, i) => {
                  const fillClass = p.status === "error"
                    ? `${styles.progressFill} ${styles.progressFillError}`
                    : p.status === "done"
                      ? `${styles.progressFill} ${styles.progressFillDone}`
                      : styles.progressFill;
                  return (
                    <div key={i} className={styles.uploadProgressItem}>
                      <span className={styles.uploadFileName}>{p.fileName}</span>
                      <div className={styles.progressTrack}>
                        <div
                          className={fillClass}
                          style={{ width: `${p.status === "done" ? 100 : p.status === "error" ? 100 : p.percent}%` }}
                        />
                      </div>
                      {p.status === "done" ? (
                        <CheckCircle className={styles.uploadDoneIcon} aria-hidden="true" />
                      ) : p.status === "error" ? (
                        <span className={styles.uploadErrorText}>Failed</span>
                      ) : (
                        <span className={styles.uploadPercent}>{p.percent}%</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        }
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
              bracket={classification.bracket}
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