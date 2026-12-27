import { notFound } from "next/navigation";
import Link from "next/link";
import { MapPin, Star, ShieldCheck, ArrowLeft } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getListingBySlug, getListingBySlugForOwner, getRecentInCategory } from "@/services/search.service";
import { getSession } from "@/services/auth.service";
import { isFavorited } from "@/services/favorite.service";
import { ListingCardDispatcher, type DispatchableListing } from "@/components/cards/listing-card-dispatcher";
import { ProfileSummary } from "@/components/ui/profile-summary";
import { SellerContact } from "@/components/seller-contact";
import { ReportListingModal } from "@/components/report-listing-modal";
import { MediaGallery } from "@/components/media-gallery";
import { ListingOwnerActions } from "@/components/listing-owner-actions";
import { ListingStatusBadge } from "@/components/profile/listing-status-badge";
import { OwnerPreviewWarning } from "@/components/owner-preview-warning";
import { FavoriteButton } from "@/components/favorite-button";
import { ListingInteractionSection } from "@/components/interaction/listing-interaction-section";
import { RecommendationSection } from "@/components/recommendations/recommendation-section";
import { getRecommendations } from "@/services/recommendation.service";
import { recordEvent } from "@/services/behavioural.service";
import type { ListingSummary } from "@/types/search.types";
import type { RecommendationItem } from "@/types/recommendation.types";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function ListingDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await auth();
  const isLoggedIn = Boolean(session?.userId);

  let listing = await getListingBySlug(slug);
  let isOwnerPreview = false;

  if (!listing && isLoggedIn) {
    const ownListing = await getListingBySlugForOwner(slug).catch(() => null);
    if (ownListing && ownListing.status !== "active") {
      listing = ownListing;
      isOwnerPreview = true;
    }
  }

  if (!listing) notFound();

  let phoneNumber: string | null = null;
  if (isLoggedIn && listing.seller) {
    try {
      // Use service-role client to bypass RLS: migration 105 dropped the
      // "public read active profiles" policy from the profile table to
      // protect PII, so the authenticated (viewer) client cannot read
      // another user's profile. The service role is safe here because we
      // are server-side, the viewer is authenticated, the listing is
      // already validated as active+approved, and we select only
      // phone_number.
      const supabase = await getSupabaseServiceRole();
      const { data: sellerProfile } = await supabase
        .from("profile")
        .select("phone_number")
        .eq("id", listing.seller.id)
        .maybeSingle();
      phoneNumber = (sellerProfile as { phone_number: string | null } | null)?.phone_number ?? null;
    } catch {
      // Service client unavailable — phone stays null
    }
  }

  const fullSession = isLoggedIn ? await getSession().catch(() => null) : null;
  const isOwner = isOwnerPreview || (fullSession?.profile?.id != null && fullSession.profile.id === listing.seller?.id);

  const similar = await getRecentInCategory(listing.category?.id ?? "", listing.id, 12);

  let recommendations: RecommendationItem[] = [];
  if (fullSession?.profile?.id && listing.status === "active") {
    const recResult = await getRecommendations({
      buyerProfileId: fullSession.profile.id,
      categoryId: listing.category?.id,
      excludeListingIds: [listing.id],
      limit: 4,
    }).catch(() => null);
    if (recResult) {
      recommendations = recResult.recommendations;
    }
  }

  const isCommercial = Boolean(
    (listing as { commercial_classification?: boolean | null }).commercial_classification,
  );

  const favorited =
    isLoggedIn && fullSession && !isOwner
      ? await isFavorited(fullSession, listing.id).catch(() => false)
      : false;

  if (fullSession?.profile?.id && listing.status === "active" && !isOwner) {
    void recordEvent({
      buyerProfileId: fullSession.profile.id,
      eventType: "listing_viewed",
      eventContext: {
        listing_id: listing.id,
        category_id: listing.category?.id,
        seller_profile_id: listing.seller?.id,
      },
    }).catch(() => {});
  }

  return (
    <div className={styles.page}>
      {isOwnerPreview && (
        <OwnerPreviewWarning status={listing.status ?? "draft"} isCommercial={isCommercial} />
      )}
      <Link href="/marketplace" className={styles.backLink}>
        <ArrowLeft className={styles.backIcon} />
        Back to marketplace
      </Link>

      <div className={styles.layout}>
        <div className={styles.mainContent}>
          <div className={styles.gallery}>
            <MediaGallery entityType="listing" entityId={listing.id} />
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

          <ListingInteractionSection
            targetRef={{ category: "listings", offeringId: listing.id }}
            offeringVisible={!isOwnerPreview}
            slug={slug}
          />

          {recommendations.length > 0 && (
            <RecommendationSection
              recommendations={recommendations}
              title="Recommended for you"
            />
          )}

          {similar.length > 0 && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>More in this category</h2>
              <div className={styles.similarGrid}>
                {similar.map((item: ListingSummary) => (
                  <ListingCardDispatcher
                    key={item.id}
                    listing={{ ...item, card_type: "produce" } as DispatchableListing}
                  />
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
            {isOwnerPreview && (
              <ListingStatusBadge status={listing.status ?? "draft"} />
            )}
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
            {(listing.geo_entity || listing.location) && (
              <p className={styles.location}>
                <MapPin className={styles.locationIcon} />
                {listing.geo_entity?.name ?? listing.location?.name}
              </p>
            )}
            {listing.category && (
              <p className={styles.category}>{listing.category.name}</p>
            )}
            {isLoggedIn && !isOwner && (
              <FavoriteButton
                listingId={listing.id}
                variant="inline"
                initialIsFavorited={favorited}
              />
            )}
          </div>

          {listing.seller && (
            <div className={styles.sellerCard}>
              <h3 className={styles.sellerTitle}>Seller</h3>
              <Link href={`/sellers/${listing.seller.id}`} className={styles.sellerLink}>
                <ProfileSummary
                  name={listing.seller.full_name ?? "Anonymous seller"}
                  avatarUrl={listing.seller.profile_image_url}
                  size="sm"
                />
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

          {isLoggedIn && (
            <ReportListingModal listingId={listing.id} />
          )}

          {isOwner && (
            <ListingOwnerActions
              listingId={listing.id}
              status={listing.status ?? "draft"}
              slug={slug}
              listingTitle={listing.title}
              isCommercial={isCommercial}
            />
          )}
        </aside>
      </div>
    </div>
  );
}