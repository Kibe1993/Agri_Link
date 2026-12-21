"use client";

import { useState } from "react";
import { Share2, Link2, MessageCircle, Check } from "lucide-react";
import type { OfferingTargetRef, ShareMethod } from "@/types/interaction.types";
import styles from "./share-button.module.css";

type ShareButtonProps = {
  targetRef: OfferingTargetRef;
  slug: string;
};

export function ShareButton({ targetRef, slug }: ShareButtonProps) {
  const [toast, setToast] = useState<string | null>(null);

  const canonicalUrl = buildCanonicalUrl(targetRef, slug);

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(null), 2500);
  }

  async function recordShare(method: ShareMethod) {
    try {
      await fetch(`/api/offerings/${targetRef.category}/${targetRef.offeringId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method, status: "initiated" }),
      });
    } catch {
      // Recording is best-effort; don't block the UX
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ url: canonicalUrl });
        await recordShare("native");
        showToast("Shared");
      } catch {
        // User cancelled — no toast
      }
      return;
    }
    await handleCopyLink();
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(canonicalUrl);
      await recordShare("copy_link");
      showToast("Link copied to clipboard");
    } catch {
      showToast("Could not copy link");
    }
  }

  async function handleWhatsAppShare() {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(canonicalUrl)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    await recordShare("whatsapp");
    showToast("Opening WhatsApp");
  }

  const hasNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div className={styles.shareContainer}>
      {hasNativeShare ? (
        <button type="button" className={styles.shareButton} onClick={handleNativeShare}>
          <Share2 size={16} aria-hidden="true" />
          <span>Share</span>
        </button>
      ) : (
        <div className={styles.shareOptions}>
          <button type="button" className={styles.shareButton} onClick={handleCopyLink}>
            <Link2 size={16} aria-hidden="true" />
            <span>Copy link</span>
          </button>
          <button type="button" className={styles.shareButton} onClick={handleWhatsAppShare}>
            <MessageCircle size={16} aria-hidden="true" />
            <span>WhatsApp</span>
          </button>
        </div>
      )}
      {toast && (
        <span className={styles.toast} role="status">
          <Check size={14} aria-hidden="true" />
          {toast}
        </span>
      )}
    </div>
  );
}

function buildCanonicalUrl(ref: OfferingTargetRef, slug: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  if (ref.category === "listings") return `${origin}/listings/${slug}`;
  if (ref.category === "services") return `${origin}/services/${ref.offeringId}`;
  return `${origin}/institutions/${ref.offeringId}`;
}