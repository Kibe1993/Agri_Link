import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, MapPin, Calendar, Package, Mail, Phone } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getSupplierStorefront } from "@/services/supplier.service";
import { getSession } from "@/services/auth.service";
import { getFavoritedListingIds } from "@/services/favorite.service";
import { ListingCard } from "@/components/listing-card";

import styles from "./page.module.css";

export default async function SupplierStorefrontPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const storefront = await getSupplierStorefront(id);
  if (!storefront) notFound();

  const session = await auth();
  const isLoggedIn = Boolean(session?.userId);
  const phoneNumber = isLoggedIn ? storefront.business_phone : null;
  const email = isLoggedIn ? storefront.business_email : null;

  const favSession = await getSession().catch(() => null);
  const favoritedIds = favSession ? await getFavoritedListingIds(favSession).catch(() => new Set<string>()) : new Set<string>();

  const memberSince = new Date(storefront.member_since).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "long",
  });

  const isVerified = storefront.verification_status === "verified";

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        {storefront.business_logo_url ? (
          <Image
            src={storefront.business_logo_url}
            alt={storefront.business_name}
            width={96}
            height={96}
            className={styles.logo}
          />
        ) : (
          <div className={styles.logoPlaceholder}>
            {storefront.business_name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className={styles.headerInfo}>
          <h1 className={styles.businessName}>{storefront.business_name}</h1>
          {storefront.business_type && (
            <p className={styles.businessType}>{storefront.business_type}</p>
          )}
          <div className={styles.badges}>
            <span className={styles.badge}>
              <Calendar className={styles.badgeIcon} />
              Member since {memberSince}
            </span>
            {storefront.county_name && (
              <span className={styles.badge}>
                <MapPin className={styles.badgeIcon} />
                {storefront.county_name}
              </span>
            )}
            {isVerified && (
              <span className={styles.verifiedBadge}>
                <ShieldCheck className={styles.badgeIcon} />
                Verified supplier
              </span>
            )}
          </div>
        </div>
      </div>

      {storefront.business_description && (
        <p className={styles.description}>{storefront.business_description}</p>
      )}

      {storefront.product_categories.length > 0 && (
        <div className={styles.categories}>
          <h2 className={styles.sectionLabel}>Product categories</h2>
          <div className={styles.categoryList}>
            {storefront.product_categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/marketplace/${cat.slug}`}
                className={styles.categoryTag}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className={styles.contactSection}>
        <h2 className={styles.sectionLabel}>Contact</h2>
        <div className={styles.contactOptions}>
          {phoneNumber && (
            <span className={styles.contactItem}>
              <Phone className={styles.contactIcon} />
              {phoneNumber}
            </span>
          )}
          {email && (
            <span className={styles.contactItem}>
              <Mail className={styles.contactIcon} />
              {email}
            </span>
          )}
          {!isLoggedIn && (
            <Link
              href={`/sign-in?redirect_url=/suppliers/${id}`}
              className={styles.signInLink}
            >
              Sign in to view contact details
            </Link>
          )}
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <Package className={styles.sectionIcon} />
          Products ({storefront.products.length})
        </h2>
        {storefront.products.length === 0 ? (
          <p className={styles.emptyText}>This supplier has no active products.</p>
        ) : (
          <div className={styles.grid}>
            {storefront.products.map((listing) => (
              <ListingCard key={listing.id} listing={listing} initialIsFavorited={favoritedIds.has(listing.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}