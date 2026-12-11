import Link from "next/link";
import { MapPin, Clock, Package } from "lucide-react";
import { getPublicBuyerRequests } from "@/services/buyer-request.service";
import { getSession } from "@/services/auth.service";
import styles from "./page.module.css";

function formatBudget(min: number | null, max: number | null): string | null {
  if (min === null && max === null) return null;
  if (min !== null && max !== null) return `KES ${min.toLocaleString()} – ${max.toLocaleString()}`;
  if (min !== null) return `From KES ${min.toLocaleString()}`;
  return `Up to KES ${(max as number).toLocaleString()}`;
}

function formatExpiry(expiresAt: string): string {
  const diff = new Date(expiresAt).getTime() - Date.now();
  const days = Math.max(0, Math.round(diff / (24 * 60 * 60 * 1000)));
  if (days <= 0) return "Expiring soon";
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

export default async function BuyerRequestsPage() {
  const [requests, session] = await Promise.all([getPublicBuyerRequests(), getSession()]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>The buyer board / Kenya</p>
          <h1 className={styles.title}>Buyer requests</h1>
          <p className={styles.subtitle}>
            See what buyers across Kenya are looking for. Contact them directly if you can supply what they need.
          </p>
        </div>
        {session?.profile ? (
          <Link href="/dashboard/buyer/requests" className={styles.cta}>
            Post a request
          </Link>
        ) : (
          <Link href="/sign-up" className={styles.cta}>
            Sign up to post a request
          </Link>
        )}
      </header>

      {requests.length === 0 ? (
        <div className={styles.emptyState}>
          <h2 className={styles.emptyTitle}>No active buyer requests</h2>
          <p className={styles.emptyText}>
            Be the first to post a request for the agricultural products you need.
          </p>
        </div>
      ) : (
        <ul className={styles.list}>
          {requests.map((request) => (
            <li key={request.id} className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.category}>{request.category_name}</span>
                <span className={styles.expiry}>
                  <Clock className={styles.expiryIcon} />
                  {formatExpiry(request.expires_at)}
                </span>
              </div>
              <h2 className={styles.cardTitle}>{request.title}</h2>
              {request.description && <p className={styles.cardDescription}>{request.description}</p>}
              <div className={styles.cardMeta}>
                {request.quantity !== null && (
                  <span className={styles.metaItem}>
                    <Package className={styles.metaIcon} />
                    {request.quantity.toLocaleString()}
                    {request.quantity_unit ? ` ${request.quantity_unit}` : ""}
                  </span>
                )}
                {request.county_name && (
                  <span className={styles.metaItem}>
                    <MapPin className={styles.metaIcon} />
                    {request.county_name}
                    {request.locality ? `, ${request.locality}` : ""}
                  </span>
                )}
                {formatBudget(request.minimum_budget, request.maximum_budget) && (
                  <span className={styles.metaItem}>{formatBudget(request.minimum_budget, request.maximum_budget)}</span>
                )}
              </div>
              {request.buyer_name && <p className={styles.buyer}>Posted by {request.buyer_name}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
