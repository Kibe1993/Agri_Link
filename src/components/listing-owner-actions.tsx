"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { DeleteListingConfirmation } from "./delete-listing-confirmation";
import { PublishButton } from "./publish-button";
import styles from "./listing-owner-actions.module.css";

type ActionGate = {
  publish: boolean;
  edit: boolean;
  delete: boolean;
};

export const OWNER_ACTION_MATRIX: Record<string, ActionGate> = {
  draft: { publish: true, edit: true, delete: true },
  awaiting_payment: { publish: true, edit: true, delete: true },
  payment_processing: { publish: false, edit: true, delete: true },
  pending_review: { publish: false, edit: true, delete: true },
  active: { publish: false, edit: true, delete: true },
  sold: { publish: false, edit: false, delete: true },
  expired: { publish: false, edit: false, delete: true },
  suspended: { publish: false, edit: false, delete: false },
  rejected: { publish: false, edit: true, delete: true },
  corrections_requested: { publish: true, edit: true, delete: true },
};

type ListingOwnerActionsProps = {
  listingId: string;
  status: string;
  slug: string;
  listingTitle: string;
  isCommercial: boolean;
  variant?: "full" | "compact";
  refreshAfterDelete?: boolean;
};

export function ListingOwnerActions({
  listingId,
  status,
  slug,
  listingTitle,
  isCommercial,
  variant = "full",
  refreshAfterDelete = false,
}: ListingOwnerActionsProps) {
  const router = useRouter();
  const [showDelete, setShowDelete] = useState(false);
  const gate = OWNER_ACTION_MATRIX[status] ?? { publish: false, edit: false, delete: false };

  return (
    <div className={`${styles.actions} ${variant === "compact" ? styles.compact : ""}`}>
      {gate.publish && (
        <PublishButton
          listingId={listingId}
          isCommercial={isCommercial}
          variant={variant === "compact" ? "compact" : "primary"}
          onPublished={() => router.refresh()}
        />
      )}
      <Link
        href={`/listings/${slug}/edit`}
        className={`${styles.editBtn} ${!gate.edit ? styles.disabled : ""}`}
        aria-disabled={!gate.edit}
        onClick={(e) => {
          if (!gate.edit) e.preventDefault();
        }}
      >
        <Pencil size={15} />
        Edit
      </Link>
      <button
        className={`${styles.deleteBtn} ${!gate.delete ? styles.disabled : ""}`}
        onClick={() => {
          if (gate.delete) setShowDelete(true);
        }}
        disabled={!gate.delete}
      >
        <Trash2 size={15} />
        Delete
      </button>
      {showDelete && (
        <DeleteListingConfirmation
          listingId={listingId}
          listingTitle={listingTitle}
          onConfirm={async () => {
            setShowDelete(false);
            if (refreshAfterDelete) {
              router.refresh();
            } else {
              router.push("/profile");
            }
          }}
          onCancel={() => setShowDelete(false)}
        />
      )}
    </div>
  );
}