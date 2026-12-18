import { getSession } from "@/services/auth.service";
import { redirect } from "next/navigation";

export default async function ProfileRedirectPage() {
  const session = await getSession();
  if (!session?.clerkUserId) redirect("/sign-in");
  if (!session?.profile?.onboarding_completed) redirect("/onboarding");
  if (!session.profile.username) redirect(`/profile/${session.profile.id}/settings`);
  redirect(`/profile/${session.profile.username}`);
}