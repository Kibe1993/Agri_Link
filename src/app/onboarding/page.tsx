import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getCounties, getProfileByClerkId } from "@/services/profile.service";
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

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Welcome to Agrilink</h1>
        <p className={styles.subtitle}>
          Tell us a bit about yourself so you can start participating in the marketplace.
        </p>
      </header>
      <SimplifiedOnboardingForm counties={counties} />
    </div>
  );
}