import { redirect } from "next/navigation";
import { getSession } from "@/services/auth.service";

export default async function ProfileRedirectPage() {
  const session = await getSession();
  if (!session?.profile?.username) {
    redirect("/sign-in");
  }
  redirect(`/profile/${session.profile.username}`);
}