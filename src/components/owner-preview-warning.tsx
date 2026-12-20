import styles from "./owner-preview-warning.module.css";

type WarningCopy = {
  label: string;
  body: string;
  variant: "draft" | "awaitingPayment" | "processing" | "pendingReview" | "rejected";
};

export function resolveOwnerPreviewWarning(
  status: string,
  isCommercial: boolean,
): WarningCopy | null {
  switch (status) {
    case "draft":
      return isCommercial
        ? {
            label: "Draft",
            body: "This is a commercial listing. It will not be visible to buyers until the listing fee is paid or a credit is used. Click Publish to continue.",
            variant: "draft",
          }
        : {
            label: "Draft",
            body: "Not yet published. Click Publish to make this listing visible to buyers.",
            variant: "draft",
          };
    case "awaiting_payment":
      return isCommercial
        ? {
            label: "Awaiting payment",
            body: "Pay the listing fee or use a credit to publish. This listing will not be visible to buyers until payment is confirmed.",
            variant: "awaitingPayment",
          }
        : {
            label: "Awaiting payment",
            body: "Click Publish to complete publication.",
            variant: "awaitingPayment",
          };
    case "payment_processing":
      return {
        label: "Payment verifying",
        body: "Payment is being verified. Your listing will be published once payment is confirmed. It is not yet visible to buyers.",
        variant: "processing",
      };
    case "pending_review":
      return {
        label: "Pending review",
        body: "Your listing is awaiting moderation approval. It is not yet visible to buyers.",
        variant: "pendingReview",
      };
    case "corrections_requested":
      return {
        label: "Corrections requested",
        body: "Please edit your listing to address the moderator's feedback, then publish.",
        variant: "pendingReview",
      };
    case "rejected":
      return {
        label: "Rejected",
        body: "This listing was not approved. Edit and republish, or delete it.",
        variant: "rejected",
      };
    default:
      return null;
  }
}

type OwnerPreviewWarningProps = {
  status: string;
  isCommercial: boolean;
};

export function OwnerPreviewWarning({ status, isCommercial }: OwnerPreviewWarningProps) {
  const copy = resolveOwnerPreviewWarning(status, isCommercial);
  if (!copy) return null;

  return (
    <div className={`${styles.banner} ${styles[copy.variant]}`} role="alert">
      <strong className={styles.label}>{copy.label}</strong>
      <span className={styles.body}>{copy.body}</span>
    </div>
  );
}