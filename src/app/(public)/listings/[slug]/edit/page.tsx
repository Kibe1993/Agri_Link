import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { ListingEditForm } from "./listing-edit-form";
import { ListingOwnerActions } from "@/components/listing-owner-actions";
import type { Listing } from "@/types/listing.types";
import styles from "./page.module.css";

const EDIT_DISABLED_STATUSES = new Set(["sold", "expired", "suspended"]);

export const dynamic = "force-dynamic";

export default async function EditListingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const session = await getSession();
  if (!session) redirect(`/sign-in?redirect_url=/listings/${slug}/edit`);

  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("listing")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (!data) notFound();
  const listing = data as unknown as Listing;

  if (listing.seller_profile_id !== session.profile?.id) {
    redirect(`/listings/${slug}`);
  }

  const editable = !EDIT_DISABLED_STATUSES.has(listing.status ?? "");
  const isCommercial = Boolean(
    (listing as { commercial_classification?: boolean | null }).commercial_classification,
  );

  return (
    <div className={styles.page}>
      <Link href={`/listings/${slug}`} className={styles.backLink}>
        <ArrowLeft className={styles.backIcon} />
        Back to listing
      </Link>
      <h1 className={styles.title}>Edit listing</h1>
      <p className={styles.subtitle}>{listing.title}</p>
      <ListingEditForm listing={listing} editable={editable} />
      <ListingOwnerActions
        listingId={listing.id}
        status={listing.status ?? "draft"}
        slug={slug}
        listingTitle={listing.title}
        isCommercial={isCommercial}
        variant="compact"
        refreshAfterDelete
      />
    </div>
  );
}