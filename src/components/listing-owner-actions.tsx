"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { DeleteListingConfirmation } from "./delete-listing-confirmation";
import styles from "./listing-owner-actions.module.css";

type ListingOwnerActionsProps = {
  listingId: string;
  status: string;
  slug: string;
  listingTitle: string;
  refreshAfterDelete?: boolean;
};

const EDIT_DISABLED_STATUSES = new Set(["sold", "expired", "suspended"]);

export function ListingOwnerActions({
  listingId,
  status,
  slug,
  listingTitle,
  refreshAfterDelete = false,
}: ListingOwnerActionsProps) {
  const router = useRouter();
  const [showDelete, setShowDelete] = useState(false);
  const editDisabled = EDIT_DISABLED_STATUSES.has(status);

  return (
    <div className={styles.actions}>
      <Link
        href={`/listings/${slug}/edit`}
        className={`${styles.editBtn} ${editDisabled ? styles.disabled : ""}`}
        aria-disabled={editDisabled}
        onClick={(e) => {
          if (editDisabled) e.preventDefault();
        }}
      >
        <Pencil size={15} />
        Edit
      </Link>
      <button
        className={styles.deleteBtn}
        onClick={() => setShowDelete(true)}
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