import { getSession } from "@/services/auth.service";
import { redirect } from "next/navigation";

/**
 * CS-4: /credits shortcut route.
 * Redirects authenticated users to their profile credits page
 * and unauthenticated users to the sign-in page.
 */
export default async function CreditsShortcutPage() {
  const session = await getSession();
  if (!session?.profile?.username) {
    redirect("/sign-in?redirect_url=/credits");
  }
  redirect(`/profile/${session.profile.username}/credits`);
}