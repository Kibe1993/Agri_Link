import Link from "next/link";
import { Phone, MessageCircle, MessageSquare } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getContactedSellers } from "@/services/favorite.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export default async function ContactedSellersPage() {
  const session = await getSession();
  if (!session?.profile) {
    return (
      <div className={styles.page}>
        <PageHeader title="Contacted sellers" description="Sign in and complete your profile to see sellers you have contacted." />
      </div>
    );
  }

  const contacted = await getContactedSellers(session);

  return (
    <div className={styles.page}>
      <PageHeader title="Contacted sellers" />
      <p className={styles.note}>
        This records contact clicks, not completed transactions. Arranging payment and collection is up to you and the seller.
      </p>
      {contacted.length === 0 ? (
        <EmptyState icon={MessageSquare} title="No contact activity yet" message="When you contact a seller from a listing, it will appear here." />
      ) : (
        <ul className={styles.list}>
          {contacted.map((entry) => {
            const Icon = entry.contact_method === "whatsapp" ? MessageCircle : Phone;
            return (
              <li key={`${entry.listing_id}-${entry.created_at}`} className={styles.card}>
                <Icon className={styles.methodIcon} />
                <div className={styles.cardBody}>
                  <Link href={`/listings/${entry.listing_slug}`} className={styles.listingLink}>
                    {entry.listing_title}
                  </Link>
                  <span className={styles.meta}>
                    {entry.contact_method === "whatsapp" ? "WhatsApp" : "Telephone"} ·{" "}
                    {new Date(entry.created_at).toLocaleDateString()}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}