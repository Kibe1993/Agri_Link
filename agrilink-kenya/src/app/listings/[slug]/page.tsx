import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { MapPin, Star, ShieldCheck, ArrowLeft } from "lucide-react";
import { hasValidClerkPublishableKey } from "@/lib/clerk-config";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getListingBySlug, getSimilarListings } from "@/services/search.service";
import { ListingCard } from "@/components/listing-card";
import { SellerContact } from "@/components/seller-contact";
import type { ListingSummary } from "@/types/search.types";
import styles from "./page.module.css";

type ListingDetail = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  price_unit: string | null;
  quantity_available: number | null;
  quantity_unit: string | null;
  condition: string;
  attributes: Record<string, unknown>;
  is_featured: boolean;
  created_at: string;
  category: { id: string; name: string; slug: string } | null;
  seller: { id: string; full_name: string | null; profile_image_url: string | null; account_type: string } | null;
  location: { id: string; name: string } | null;
  listing_image: Array<{ id: string; image_url: string | null; is_primary: boolean; display_order: number }>;
};

export default async function ListingDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const listing = (await getListingBySlug(slug)) as ListingDetail | null;

  if (!listing) notFound();

  const session = hasValidClerkPublishableKey
    ? await (await import("@clerk/nextjs/server")).auth()
    : null;
  const isLoggedIn = Boolean(session?.userId);

  let phoneNumber: string | null = null;
  if (isLoggedIn && listing.seller) {
    const supabase = await getSupabaseServer();
    const { data: sellerProfile } = await supabase
      .from("profile")
      .select("phone_number")
      .eq("id", listing.seller.id)
      .maybeSingle();
    phoneNumber = (sellerProfile as { phone_number: string | null } | null)?.phone_number ?? null;
  }

  const similar = await getSimilarListings(listing.category?.id ?? "", listing.id, 12);
  const images = [...listing.listing_image].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1;
    if (!a.is_primary && b.is_primary) return 1;
    return a.display_order - b.display_order;
  });

  return (
    <div className={styles.page}>
      <Link href="/marketplace" className={styles.backLink}>
        <ArrowLeft className={styles.backIcon} />
        Back to marketplace
      </Link>

      <div className={styles.layout}>
        <div className={styles.mainContent}>
          <div className={styles.gallery}>
            {images.length > 0 ? (
              images.map((img) => (
                <div key={img.id} className={styles.galleryImage}>
                  {img.image_url && (
                    <Image
                      src={img.image_url}
                      alt={listing.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 60vw"
                      className={styles.image}
                    />
                  )}
                </div>
              ))
            ) : (
              <div className={styles.noImage}>No images available</div>
            )}
          </div>

          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Description</h2>
            <p className={styles.description}>{listing.description ?? "No description provided."}</p>
          </div>

          {Object.keys(listing.attributes).length > 0 && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Specifications</h2>
              <dl className={styles.specs}>
                {Object.entries(listing.attributes).map(([key, value]) => (
                  <div key={key} className={styles.specRow}>
                    <dt className={styles.specKey}>{key.replace(/_/g, " ")}</dt>
                    <dd className={styles.specValue}>{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {similar.length > 0 && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Similar listings</h2>
              <div className={styles.similarGrid}>
                {similar.map((item: ListingSummary) => (
                  <ListingCard key={item.id} listing={item} />
                ))}
              </div>
            </div>
          )}
        </div>

        <aside className={styles.sidebar}>
          <div className={styles.listingCard}>
            {listing.is_featured && (
              <span className={styles.featuredBadge}>
                <Star className={styles.starIcon} />
                Sponsored
              </span>
            )}
            <h1 className={styles.title}>{listing.title}</h1>
            <p className={styles.price}>
              KES {listing.price.toLocaleString()}
              {listing.price_unit && <span className={styles.priceUnit}> {listing.price_unit}</span>}
            </p>
            {listing.quantity_available !== null && (
              <p className={styles.quantity}>
                {listing.quantity_available} {listing.quantity_unit ?? ""} available
              </p>
            )}
            <p className={styles.condition}>Condition: {listing.condition.replace(/_/g, " ")}</p>
            {listing.location && (
              <p className={styles.location}>
                <MapPin className={styles.locationIcon} />
                {listing.location.name}
              </p>
            )}
            {listing.category && (
              <p className={styles.category}>{listing.category.name}</p>
            )}
          </div>

          {listing.seller && (
            <div className={styles.sellerCard}>
              <h3 className={styles.sellerTitle}>Seller</h3>
              <Link href={`/sellers/${listing.seller.id}`} className={styles.sellerLink}>
                {listing.seller.profile_image_url && (
                  <Image
                    src={listing.seller.profile_image_url}
                    alt={listing.seller.full_name ?? "Seller"}
                    width={48}
                    height={48}
                    className={styles.sellerAvatar}
                  />
                )}
                <div className={styles.sellerInfo}>
                  <span className={styles.sellerName}>{listing.seller.full_name ?? "Anonymous seller"}</span>
                  <span className={styles.sellerType}>{listing.seller.account_type.replace(/_/g, " ")}</span>
                </div>
              </Link>
              <div className={styles.safetyAdvice}>
                <ShieldCheck className={styles.shieldIcon} />
                <p>Meet in a safe public place. Verify the product before paying.</p>
              </div>
            </div>
          )}

          <SellerContact
            phoneNumber={phoneNumber}
            isLoggedIn={isLoggedIn}
            signInHref={`/sign-in?redirect_url=/listings/${slug}`}
          />
        </aside>
      </div>
    </div>
  );
}
