import Link from "next/link";
import Image from "next/image";
import { ShieldCheck, MapPin, Package } from "lucide-react";
import type { SupplierStorefront } from "@/types/supplier.types";
import styles from "./storefront-card.module.css";

type Props = {
  supplier: Pick<
    SupplierStorefront,
    "profile_id" | "business_name" | "business_logo_url" | "verification_status" | "county_name" | "business_location"
  > & { productCount?: number };
};

export function StorefrontCard({ supplier }: Props) {
  const isVerified = supplier.verification_status === "verified";
  const href = `/suppliers/${supplier.profile_id}`;

  return (
    <Link href={href} className={styles.card}>
      <div className={styles.header}>
        {supplier.business_logo_url ? (
          <Image src={supplier.business_logo_url} alt={supplier.business_name} width={48} height={48} className={styles.logo} />
        ) : (
          <div className={styles.logoPlaceholder}>
            {supplier.business_name.charAt(0).toUpperCase()}
          </div>
        )}
        <div className={styles.info}>
          <h3 className={styles.name}>{supplier.business_name}</h3>
          {isVerified && (
            <span className={styles.verifiedBadge}>
              <ShieldCheck className={styles.verifiedIcon} />
              Verified
            </span>
          )}
        </div>
      </div>
      <div className={styles.meta}>
        {supplier.county_name && (
          <span className={styles.metaItem}>
            <MapPin className={styles.metaIcon} />
            {supplier.county_name}
          </span>
        )}
        {supplier.productCount !== undefined && (
          <span className={styles.metaItem}>
            <Package className={styles.metaIcon} />
            {supplier.productCount} {supplier.productCount === 1 ? "product" : "products"}
          </span>
        )}
      </div>
    </Link>
  );
}