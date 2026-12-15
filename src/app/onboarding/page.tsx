import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getCounties, getProfileByClerkId } from "@/services/profile.service";
import { getCapabilities } from "@/services/capability.service";
import { getDashboardRoute } from "@/lib/routes";
import { OnboardingForm } from "@/components/onboarding-form";
import styles from "./page.module.css";

export default async function OnboardingPage() {
  const session = await auth();
  if (!session?.userId) redirect("/sign-in");

  const profile = await getProfileByClerkId(session.userId);
  if (profile?.onboarding_completed) {
    const capabilities = await getCapabilities(profile.id);
    redirect(getDashboardRoute(capabilities));
  }

  const counties = await getCounties();

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Complete your profile</h1>
        <p className={styles.subtitle}>
          Tell us a bit about yourself so you can start trading on Agrilink.
        </p>
      </header>
      <OnboardingForm counties={counties} clerkUserId={session.userId} />
    </div>
  );
}