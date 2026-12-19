import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCounties, getProfileByClerkId } from "@/services/profile.service";
import { getGeoHierarchy } from "@/services/geo.service";
import { SimplifiedOnboardingForm } from "@/components/simplified-onboarding-form";
import styles from "./page.module.css";

const ADMIN_ROLES = new Set(["super_admin", "admin", "moderator", "support"]);

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  const role = (clerkUser?.publicMetadata?.role as string | undefined) ?? null;
  if (role && ADMIN_ROLES.has(role)) {
    redirect("/admin");
  }

  const profile = await getProfileByClerkId(session.userId);
  if (profile?.profile_completed) {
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
          Tell us a bit about yourself to set up your profile.
        </p>
      </header>
      <SimplifiedOnboardingForm
        defaultFirstName={profile?.first_name ?? null}
        defaultLastName={profile?.last_name ?? null}
        defaultPhone={profile?.phone_number ?? null}
        counties={counties}
        geoCounties={geoCounties}
      />
    </div>
  );
}