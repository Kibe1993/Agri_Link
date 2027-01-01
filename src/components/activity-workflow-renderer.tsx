"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle, Loader2, AlertCircle, ExternalLink } from "lucide-react";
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
import { PhoneNumberPrompt } from "@/components/phone-number-prompt";
import { buildCanonicalPayload, type CanonicalFormState } from "@listing-shared/index";
import styles from "./activity-workflow-renderer.module.css";

type ClassificationPreviewData = {
  isCommercial: boolean;
  bracket: CommercialBracketSummary | null;
  tokenRate: number;
  creditCost: number;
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
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [creditsAvailable, setCreditsAvailable] = useState(0);
  const [creditCost, setCreditCost] = useState(0);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [paymentPending, setPaymentPending] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [paymentPolling, setPaymentPolling] = useState(false);
  const [paymentTimedOut, setPaymentTimedOut] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [needsPhoneNumber, setNeedsPhoneNumber] = useState(false);

  // Poll payment status until confirmed, failed, or timeout (3 minutes).
  useEffect(() => {
    if (!paymentId || !paymentPending) return;

    let cancelled = false;
    let attempt = 0;
    const MAX_ATTEMPTS = 36; // 36 × 5s = 3 minutes
    const INTERVAL_MS = 5_000;

    const poll = async () => {
      if (cancelled || !paymentId) return;
      attempt++;
      if (attempt > MAX_ATTEMPTS) {
        if (!cancelled) {
          setPaymentPolling(false);
          setPaymentTimedOut(true);
        }
        return;
      }
      try {
        const res = await fetch(`/api/payments/${paymentId}`);
        if (!res.ok) return;
        const body = (await res.json()) as { payment?: { status?: string } };
        const status = body.payment?.status;
        if (status === "successful" && !cancelled) {
          setPaymentPolling(false);
          setPaymentPending(false);
          setPublished(true);
          router.refresh();
        } else if (status === "failed" && !cancelled) {
          setPaymentPolling(false);
          setPaymentPending(false);
          setPublishError("Payment failed. Please try publishing again.");
        }
      } catch {
        // transient network error — keep polling
      }
    };

    setPaymentPolling(true);
    setPaymentTimedOut(false);
    poll();
    const interval = setInterval(poll, INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [paymentId, paymentPending, router]);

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
      // Build the canonical payload using the same builder as mobile.
      // This ensures web and mobile send identical data shapes.
      // Category-specific fields (breed, age, etc.) go in type_specific,
      // which buildCanonicalPayload nests under attributes.type_specific.
      // This matches the mobile form's approach (parity fix).
      const formAttributes = values.attributes ?? {};
      const { type_specific: _stripped, ...categoryAttrs } = formAttributes;
      const canonicalState: CanonicalFormState = {
        category_id: values.category_id,
        custom_category: values.custom_category,
        title: values.title,
        description: values.description,
        price: values.price,
        price_type: values.price_type,
        price_unit: values.price_unit,
        quantity_available: values.quantity_available,
        quantity_unit: values.quantity_unit,
        condition: "not_applicable",
        location_id: values.location_id,
        locality: values.locality,
        attributes: {},
        type_specific: categoryAttrs as Record<string, string | null>,
        contact_preferences: { telephone: true, whatsapp: true },
        images: [],
      };
      const payload = buildCanonicalPayload(canonicalState, "produce", workflow.activity);

      console.info("[create-listing] payload being sent:", JSON.stringify(payload, null, 2));

      const response = await fetch("/api/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        console.error("[create-listing] server rejection:", response.status, JSON.stringify(data, null, 2));
        const details = data.details as { path: (string | number)[]; message: string }[] | undefined;
        if (details && details.length > 0) {
          const msg = details.map((d) => `${d.path.join(".")}: ${d.message}`).join("; ");
          throw new Error(msg);
        }
        throw new Error(data.error ?? "Failed to create listing");
      }
      const data = (await response.json()) as {
        listing: { id: string };
        paymentRequired: boolean;
        paymentOptions?: { creditsAvailable: number; creditCost: number; subscriptionActive: boolean };
      };
      const listingId = data.listing.id;

      setPaymentRequired(data.paymentRequired);
      setCreditsAvailable(data.paymentOptions?.creditsAvailable ?? 0);
      setCreditCost(data.paymentOptions?.creditCost ?? 0);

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

      setCreatedListingId(listingId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  const showProgressiveInfo =
    workflow.verificationRequirements.length > 0 || workflow.allowsOrganisation;

  const handlePublish = useCallback(async () => {
    if (!createdListingId) return;
    setPublishing(true);
    setPublishError(null);
    setPaymentPending(false);
    setPaymentMessage(null);
    setPaymentId(null);
    setPaymentTimedOut(false);
    try {
      const useCredit = paymentRequired && creditsAvailable > 0;
      console.info("[publish] Publishing listing", {
        listingId: createdListingId,
        paymentRequired,
        creditsAvailable,
        useCredit,
      });
      const response = await fetch(`/api/listings/${createdListingId}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useCredit }),
      });
      const data = (await response.json()) as {
        status: string;
        message?: string;
        paymentId?: string;
        fee?: number;
        customerMessage?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error ?? data.message ?? "Failed to publish listing");
      }
      if (data.status === "active") {
        console.info("[publish] Listing published successfully", { listingId: createdListingId });
        setPublished(true);
      } else if (data.status === "pending") {
        console.info("[publish] Payment initiated", { listingId: createdListingId, paymentId: data.paymentId });
        setPaymentPending(true);
        setPaymentId(data.paymentId ?? null);
        setPaymentMessage(data.customerMessage ?? "Check your phone for the M-Pesa payment prompt.");
      }
    } catch (err) {
      console.error("[publish] Failed —", err);
      const msg = err instanceof Error ? err.message : "Failed to publish listing";
      if (/phone number/i.test(msg)) {
        setNeedsPhoneNumber(true);
        setPublishError(null);
      } else {
        setPublishError(msg);
      }
    } finally {
      setPublishing(false);
    }
  }, [createdListingId, paymentRequired, creditsAvailable]);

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

              {published ? (
                <>
                  <p className={styles.successMessage}>
                    Your listing is now live and visible to buyers in the marketplace.
                  </p>
                  <div className={styles.successActions}>
                    <Button
                      as="link"
                      href={`/listings/${createdListingId}`}
                      variant="primary"
                      size="md"
                    >
                      <ExternalLink className={styles.actionIcon} aria-hidden="true" />
                      View Listing
                    </Button>
                    <Button variant="secondary" size="md" onClick={handleFinish}>
                      Finish
                    </Button>
                  </div>
                </>
              ) : paymentPending ? (
                <>
                  <div className={styles.paymentPendingBanner} role="status">
                    <AlertCircle className={styles.paymentIcon} aria-hidden="true" />
                    <p className={styles.paymentMessage}>
                      {paymentMessage ?? "Check your phone for the M-Pesa payment prompt."}
                    </p>
                  </div>
                  {paymentTimedOut ? (
                    <p className={styles.successMessage}>
                      Payment confirmation timed out. If you completed the M-Pesa payment,
                      your listing will be published automatically within a few minutes.
                    </p>
                  ) : paymentPolling ? (
                    <>
                      <p className={styles.successMessage}>
                        Confirming your payment... Your listing will go live automatically
                        once confirmed.
                      </p>
                      <Loader2 className={styles.spinner} aria-hidden="true" />
                    </>
                  ) : (
                    <p className={styles.successMessage}>
                      Once payment is confirmed, your listing will be published automatically.
                    </p>
                  )}
                  <div className={styles.successActions}>
                    <Button variant="secondary" size="md" onClick={handleFinish}>
                      Finish
                    </Button>
                  </div>
                </>
              ) : (
                <>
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

                  {needsPhoneNumber && (
                    <PhoneNumberPrompt
                      listingId={createdListingId}
                      onSaved={() => {
                        setNeedsPhoneNumber(false);
                        handlePublish();
                      }}
                    />
                  )}

                  {publishError && !needsPhoneNumber && (
                    <div className={styles.uploadErrorBanner} role="alert">
                      {publishError}
                    </div>
                  )}

                  <div className={styles.publishInfo}>
                    {!paymentRequired ? (
                      <p className={styles.freeNote}>This is a community post — no payment required to publish.</p>
                    ) : creditsAvailable > 0 && creditCost > 0 ? (
                      <p className={styles.publishInfoText}>
                        You have <strong>{creditsAvailable}</strong> credit{creditsAvailable === 1 ? "" : "s"} available.
                        Publishing will use <strong>{creditCost}</strong> credit{creditCost === 1 ? "" : "s"}.
                        {creditsAvailable < creditCost && (
                          <>
                            {" "}
                            <strong>Not enough credits</strong> — buy more or pay with M-Pesa.
                          </>
                        )}
                      </p>
                    ) : (
                      <p className={styles.publishInfoText}>
                        This listing requires a fee. You will receive an M-Pesa prompt to complete payment.
                      </p>
                    )}
                  </div>

                  <div className={styles.successActions}>
                    <Button
                      variant="primary"
                      size="md"
                      onClick={handlePublish}
                      loading={publishing}
                      disabled={publishing}
                    >
                      {publishing ? "Publishing..." : "Publish Listing"}
                    </Button>
                    <Button variant="secondary" size="md" onClick={handleFinish}>
                      Save as Draft
                    </Button>
                  </div>
                </>
              )}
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
        activity={workflow.activity}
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
            creditCost={classification.creditCost}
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