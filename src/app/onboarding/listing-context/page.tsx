import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getProfileByClerkId } from "@/services/profile.service";
import { ListingContextOnboardingForm } from "@/components/listing-context-onboarding-form";
import styles from "./page.module.css";

const ADMIN_ROLES = new Set(["super_admin", "admin", "moderator", "support"]);

export default async function ListingContextOnboardingPage() {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const clerkUser = await currentUser();
  const role = (clerkUser?.publicMetadata?.role as string | undefined) ?? null;
  if (role && ADMIN_ROLES.has(role)) {
    redirect("/create");
  }

  const profile = await getProfileByClerkId(session.userId);
  if (!profile?.profile_completed) redirect("/onboarding");
  if (profile.first_listing_onboarding_completed) redirect("/create");

  return (
    <div className={styles.page}>
      <nav className={styles.topBar}>
        <Link href="/create" className={styles.backLink}>
          <ArrowLeft className={styles.backIcon} aria-hidden="true" />
          <span>Back to Create</span>
        </Link>
      </nav>
      <header className={styles.header}>
        <h1 className={styles.title}>What do you want to do on Agrilink?</h1>
        <p className={styles.subtitle}>
          Tell us about your marketplace participation so we can set up the right listing experience for you.
        </p>
      </header>
      <ListingContextOnboardingForm />
    </div>
  );
}