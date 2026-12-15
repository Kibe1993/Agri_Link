import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Flag } from "lucide-react";
import { getModerationQueue } from "@/services/moderation.service";
import type { ModerationQueueItem, OfferingFamily } from "@/types/moderation.types";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ family?: string }>;
}) {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const clerkUser = await (await import("@clerk/nextjs/server")).currentUser();
  const role = (clerkUser?.publicMetadata?.role as string | undefined) ?? null;
  if (role !== "admin" && role !== "moderator") redirect("/dashboard");

  const { family } = await searchParams;
  const validFamilies: OfferingFamily[] = ["listing", "service", "institutional"];
  const selectedFamily = family && validFamilies.includes(family as OfferingFamily)
    ? (family as OfferingFamily)
    : undefined;

  const queue = await getModerationQueue(1, 50, selectedFamily);

  return (
    <div className={styles.page}>
      <PageHeader
        title="Moderation queue"
        description={`${queue.total} item${queue.total !== 1 ? "s" : ""} awaiting review.`}
      />

      <div className={styles.familyFilters}>
        <Link
          href="/admin/moderation"
          className={`${styles.familyLink} ${!selectedFamily ? styles.familyLinkActive : ""}`}
        >
          All
        </Link>
        <Link
          href="/admin/moderation?family=listing"
          className={`${styles.familyLink} ${selectedFamily === "listing" ? styles.familyLinkActive : ""}`}
        >
          Listings
        </Link>
        <Link
          href="/admin/moderation?family=service"
          className={`${styles.familyLink} ${selectedFamily === "service" ? styles.familyLinkActive : ""}`}
        >
          Service offerings
        </Link>
        <Link
          href="/admin/moderation?family=institutional"
          className={`${styles.familyLink} ${selectedFamily === "institutional" ? styles.familyLinkActive : ""}`}
        >
          Institutional offerings
        </Link>
      </div>

      {queue.items.length === 0 ? (
        <EmptyState icon={Flag} title="No items" message="No items pending review." />
      ) : (
        <div className={styles.queue}>
          {queue.items.map((item: ModerationQueueItem) => (
            <div key={`${item.family}-${item.id}`} className={styles.queueItem}>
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
                  {item.category_name}
                  {item.price > 0 && ` · KES ${item.price.toLocaleString()}`}
                  {` · ${item.seller_name ?? "Unknown"}`}
                </p>
                <p className={styles.itemRef}>
                  Ref: {item.reference} · Family: {item.family}
                </p>
                {item.description && (
                  <p className={styles.itemDesc}>{item.description.slice(0, 200)}</p>
                )}
              </div>
              <div className={styles.itemActions}>
                <ModerationActions itemId={item.id} family={item.family} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ModerationActions({ itemId, family }: { itemId: string; family: OfferingFamily }) {
  const actionBase =
    family === "listing"
      ? `/api/admin/moderation/${itemId}/decision`
      : family === "service"
        ? `/api/admin/moderation/services/${itemId}/decision`
        : `/api/admin/moderation/institutional/${itemId}/decision`;

  return (
    <div className={styles.actionButtons}>
      <form action={actionBase} method="post">
        <input type="hidden" name="decision" value="approve" />
        <Button type="submit" variant="primary">Approve</Button>
      </form>
      <form action={actionBase} method="post">
        <input type="hidden" name="decision" value="reject" />
        <Button type="submit" variant="danger">Reject</Button>
      </form>
      <form action={actionBase} method="post">
        <input type="hidden" name="decision" value="corrections" />
        <Button type="submit" variant="secondary">Corrections</Button>
      </form>
      <form action={actionBase} method="post">
        <input type="hidden" name="decision" value="suspend" />
        <Button type="submit" variant="danger">Suspend</Button>
      </form>
    </div>
  );
}