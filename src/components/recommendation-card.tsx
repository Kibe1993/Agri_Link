"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, X, Star } from "lucide-react";
import type { RecommendationItem } from "@/types/recommendation.types";
import styles from "./recommendation-card.module.css";

type Props = {
  recommendation: RecommendationItem;
  onSave?: (listingId: string) => void;
  onDismiss?: (listingId: string) => void;
};

export function RecommendationCard({ recommendation, onSave, onDismiss }: Props) {
  const [saving, setSaving] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const listing = recommendation.listing;

  async function handleSave() {
    setSaving(true);
    try {
      await fetch(`/api/favorites/${listing.id}`, { method: "POST" });
      onSave?.(listing.id);
    } finally {
      setSaving(false);
    }
  }

  async function handleDismiss() {
    setDismissing(true);
    try {
      await fetch(`/api/recommendations/${listing.id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackType: "not_relevant" }),
      });
      onDismiss?.(listing.id);
    } finally {
      setDismissing(false);
    }
  }

  return (
    <article className={styles.card}>
      <Link href={`/listings/${listing.slug}`} className={styles.imageLink}>
        {listing.primary_image_url ? (
          <Image src={listing.primary_image_url} alt={listing.title} width={400} height={180} className={styles.image} />
        ) : (
          <div className={styles.imagePlaceholder} aria-hidden="true" />
        )}
      </Link>

      <div className={styles.content}>
        <Link href={`/listings/${listing.slug}`} className={styles.title}>
          {listing.title}
        </Link>

        <p className={styles.price}>
          KES {listing.price.toLocaleString()}
          {listing.price_unit && <span className={styles.priceUnit}> / {listing.price_unit}</span>}
        </p>

        <p className={styles.explanation}>{recommendation.explanation}</p>

        <div className={styles.meta}>
          <span className={styles.confidence}>
            <Star className={styles.confidenceIcon} aria-hidden="true" />
            {Math.round(recommendation.relevanceScore * 100)}% match
          </span>
          {listing.is_featured && <span className={styles.featured}>Featured</span>}
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.saveButton}
            onClick={handleSave}
            disabled={saving}
            aria-label="Save listing"
          >
            <Heart className={styles.actionIcon} aria-hidden="true" />
            {saving ? "Saving..." : "Save"}
          </button>
          <button
            type="button"
            className={styles.dismissButton}
            onClick={handleDismiss}
            disabled={dismissing}
            aria-label="Not relevant"
          >
            <X className={styles.actionIcon} aria-hidden="true" />
            {dismissing ? "..." : "Not relevant"}
          </button>
        </div>
      </div>
    </article>
  );
}