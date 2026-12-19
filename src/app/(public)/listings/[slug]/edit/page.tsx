import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { ListingEditForm } from "./listing-edit-form";
import type { Listing } from "@/types/listing.types";
import styles from "./page.module.css";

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
  const listing = data as Listing;

  if (listing.seller_profile_id !== session.profile?.id) {
    redirect(`/listings/${slug}`);
  }

  return (
    <div className={styles.page}>
      <Link href={`/listings/${slug}`} className={styles.backLink}>
        <ArrowLeft className={styles.backIcon} />
        Back to listing
      </Link>
      <h1 className={styles.title}>Edit listing</h1>
      <p className={styles.subtitle}>{listing.title}</p>
      <ListingEditForm listing={listing} />
    </div>
  );
}