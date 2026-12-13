import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Image from "next/image";
import { getModerationQueue } from "@/services/moderation.service";
import type { ModerationQueueItem } from "@/types/moderation.types";
import styles from "./page.module.css";

export default async function ModerationPage() {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const clerkUser = await (await import("@clerk/nextjs/server")).currentUser();
  const role = (clerkUser?.publicMetadata?.role as string | undefined) ?? null;
  if (role !== "admin" && role !== "moderator") redirect("/dashboard");

  const queue = await getModerationQueue(1, 50);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Moderation queue</h1>
        <p className={styles.subtitle}>
          {queue.total} listing{queue.total !== 1 ? "s" : ""} awaiting review.
        </p>
      </header>

      {queue.items.length === 0 ? (
        <div className={styles.empty}>
          <p>No listings pending review.</p>
        </div>
      ) : (
        <div className={styles.queue}>
          {queue.items.map((item: ModerationQueueItem) => (
            <div key={item.id} className={styles.queueItem}>
              <div className={styles.itemImage}>
                {item.primary_image_url ? (
                  <Image
                    src={item.primary_image_url}
                    alt={item.title}
                    fill
                    sizes="120px"
                    className={styles.thumbnail}
                    loading="lazy"
                  />
                ) : (
                  <div className={styles.noImage}>No image</div>
                )}
              </div>
              <div className={styles.itemContent}>
                <h2 className={styles.itemTitle}>{item.title}</h2>
                <p className={styles.itemMeta}>
                  {item.category_name} · KES {item.price.toLocaleString()} · {item.seller_name ?? "Unknown"}
                </p>
                <p className={styles.itemRef}>Ref: {item.reference}</p>
                {item.description && (
                  <p className={styles.itemDesc}>{item.description.slice(0, 200)}</p>
                )}
              </div>
              <div className={styles.itemActions}>
                <ModerationActions listingId={item.id} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ModerationActions({ listingId }: { listingId: string }) {
  return (
    <div className={styles.actionButtons}>
      <form action={`/api/admin/moderation/${listingId}/decision`} method="post">
        <input type="hidden" name="decision" value="approve" />
        <button type="submit" className={styles.approveButton}>Approve</button>
      </form>
      <form action={`/api/admin/moderation/${listingId}/decision`} method="post">
        <input type="hidden" name="decision" value="reject" />
        <button type="submit" className={styles.rejectButton}>Reject</button>
      </form>
      <form action={`/api/admin/moderation/${listingId}/decision`} method="post">
        <input type="hidden" name="decision" value="corrections" />
        <button type="submit" className={styles.correctionsButton}>Corrections</button>
      </form>
      <form action={`/api/admin/moderation/${listingId}/decision`} method="post">
        <input type="hidden" name="decision" value="suspend" />
        <button type="submit" className={styles.suspendButton}>Suspend</button>
      </form>
    </div>
  );
}