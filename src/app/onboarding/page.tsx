import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCounties, getProfileByClerkId } from "@/services/profile.service";
import { getGeoHierarchy } from "@/services/geo.service";
import { SimplifiedOnboardingForm } from "@/components/simplified-onboarding-form";
import styles from "./page.module.css";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const profile = await getProfileByClerkId(session.userId);
  if (profile?.onboarding_completed) {
    redirect("/");
  }

  const counties = await getCounties();
  const geoCounties = await getGeoHierarchy(undefined, "county");

  return (
    <div className={styles.page}>
      <nav className={styles.topBar}>
        <Link href="/" className={styles.backLink}>
          <ArrowLeft className={styles.backIcon} aria-hidden="true" />
          <span>Back to home</span>
        </Link>
      </nav>
      <header className={styles.header}>
        <h1 className={styles.title}>Welcome to Agrilink</h1>
        <p className={styles.subtitle}>
          Tell us a bit about yourself so you can start participating in the marketplace.
        </p>
      </header>
      <SimplifiedOnboardingForm counties={counties} geoCounties={geoCounties} />
    </div>
  );
}