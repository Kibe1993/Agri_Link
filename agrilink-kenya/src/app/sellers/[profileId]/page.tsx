import { notFound } from "next/navigation";
import Image from "next/image";
import { ShieldCheck, MapPin, Calendar } from "lucide-react";
import { hasValidClerkPublishableKey } from "@/lib/clerk-config";
import { getSupabaseServer } from "@/lib/supabase/server";
import { getSellerListings } from "@/services/search.service";
import { ListingCard } from "@/components/listing-card";
import { SellerContact } from "@/components/seller-contact";
import type { ListingSummary } from "@/types/search.types";
import type { Profile } from "@/types/auth.types";
import styles from "./page.module.css";

export default async function SellerProfilePage({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const supabase = await getSupabaseServer();

  const { data: seller } = await supabase
    .from("profile")
    .select("*")
    .eq("id", profileId)
    .eq("is_active", true)
    .maybeSingle();

  if (!seller) notFound();
  const profile = seller as Profile;

  const session = hasValidClerkPublishableKey
    ? await (await import("@clerk/nextjs/server")).auth()
    : null;
  const isLoggedIn = Boolean(session?.userId);
  const phoneNumber = isLoggedIn ? profile.phone_number : null;

  const { data: business } = await supabase
    .from("business_profile")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle();

  const listings = await getSellerListings(profileId, 20);
  const memberSince = new Date(profile.created_at).toLocaleDateString("en-KE", {
    year: "numeric",
    month: "long",
  });

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        {profile.profile_image_url && (
          <Image
            src={profile.profile_image_url}
            alt={profile.full_name ?? "Seller"}
            width={80}
            height={80}
            className={styles.avatar}
          />
        )}
        <div className={styles.headerInfo}>
          <h1 className={styles.name}>{profile.full_name ?? "Anonymous seller"}</h1>
          <p className={styles.accountType}>{profile.account_type.replace(/_/g, " ")}</p>
          <div className={styles.badges}>
            <span className={styles.badge}>
              <Calendar className={styles.badgeIcon} />
              Member since {memberSince}
            </span>
            {profile.county_id && (
              <span className={styles.badge}>
                <MapPin className={styles.badgeIcon} />
                Kenya
              </span>
            )}
            {business && (business as { verification_status: string }).verification_status === "verified" && (
              <span className={styles.verifiedBadge}>
                <ShieldCheck className={styles.badgeIcon} />
                Verified business
              </span>
            )}
          </div>
        </div>
      </div>

      <SellerContact
        phoneNumber={phoneNumber}
        isLoggedIn={isLoggedIn}
        signInHref={`/sign-in?redirect_url=/sellers/${profileId}`}
      />

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>
          Active listings ({listings.length})
        </h2>
        {listings.length === 0 ? (
          <p className={styles.emptyText}>This seller has no active listings.</p>
        ) : (
          <div className={styles.grid}>
            {listings.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
