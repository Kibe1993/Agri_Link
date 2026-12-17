import { getSession } from "@/services/auth.service";
import { ProfileMessages } from "@/components/profile/profile-messages";
import { notFound, redirect } from "next/navigation";

export default async function ProfileMessagesPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  return <ProfileMessages />;
}