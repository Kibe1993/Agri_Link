import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCounties, getProfileByClerkId } from "@/services/profile.service";
import { getGeoHierarchy } from "@/services/geo.service";
import { ListingContextOnboardingForm } from "@/components/listing-context-onboarding-form";
import styles from "./page.module.css";

export default async function ListingContextOnboardingPage() {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const profile = await getProfileByClerkId(session.userId);
  if (!profile?.onboarding_completed) redirect("/onboarding");
  if (profile.commercial_onboarding_completed) redirect("/create");

  const counties = await getCounties();
  const geoCounties = await getGeoHierarchy(undefined, "county");

  return (
    <div className={styles.page}>
      <nav className={styles.topBar}>
        <Link href="/create" className={styles.backLink}>
          <ArrowLeft className={styles.backIcon} aria-hidden="true" />
          <span>Back to Create</span>
        </Link>
      </nav>
      <header className={styles.header}>
        <h1 className={styles.title}>Set up your commercial context</h1>
        <p className={styles.subtitle}>
          Tell us your operating location and what you do so we can connect you with the right marketplace.
        </p>
      </header>
      <ListingContextOnboardingForm counties={counties} geoCounties={geoCounties} />
    </div>
  );
}