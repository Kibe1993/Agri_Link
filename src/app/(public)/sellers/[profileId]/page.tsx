import { notFound } from "next/navigation";
import Image from "next/image";
import { ShieldCheck, MapPin, Calendar } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSellerListings } from "@/services/search.service";
import { getSession } from "@/services/auth.service";
import { getFavoritedListingIds } from "@/services/favorite.service";
import { ListingCard } from "@/components/listing-card";
import { SellerContact } from "@/components/seller-contact";
import type { ListingSummary } from "@/types/search.types";
import styles from "./page.module.css";

type SellerPublic = {
  id: string;
  full_name: string | null;
  profile_image_url: string | null;
  county_id: string | null;
  locality: string | null;
  account_type: string | null;
  is_active: boolean;
  created_at: string;
};

export default async function SellerProfilePage({ params }: { params: Promise<{ profileId: string }> }) {
  const { profileId } = await params;
  const supabase = await getSupabasePublic();

  const { data: seller } = await supabase
    .from("profile_public")
    .select("id, full_name, profile_image_url, county_id, locality, account_type, is_active, created_at")
    .eq("id", profileId)
    .maybeSingle();

  if (!seller) notFound();
  const profile = seller as SellerPublic;

  const session = await auth();
  const isLoggedIn = Boolean(session?.userId);

  let phoneNumber: string | null = null;
  if (isLoggedIn) {
    try {
      const authClient = await getSupabaseAuthenticated();
      const { data: fullProfile } = await authClient
        .from("profile")
        .select("phone_number")
        .eq("id", profileId)
        .maybeSingle();
      phoneNumber = (fullProfile as { phone_number: string | null } | null)?.phone_number ?? null;
    } catch {
      // Token unavailable — phone stays null
    }
  }

  const { data: business } = await supabase
    .from("business_profile_public")
    .select("verification_status")
    .eq("profile_id", profileId)
    .maybeSingle();

  const listings = await getSellerListings(profileId, 20);
  const favSession = await getSession().catch(() => null);
  const favoritedIds = favSession ? await getFavoritedListingIds(favSession).catch(() => new Set<string>()) : new Set<string>();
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
          <p className={styles.accountType}>{profile.account_type?.replace(/_/g, " ") ?? "Member"}</p>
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
              <ListingCard key={listing.id} listing={listing} initialIsFavorited={favoritedIds.has(listing.id)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}