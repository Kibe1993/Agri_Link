import { getSession } from "@/services/auth.service";
import { getCredits, getCreditTransactions } from "@/services/credit.service";
import { ProfileCredits } from "@/components/profile/profile-credits";
import { notFound, redirect } from "next/navigation";

export default async function ProfileCreditsPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const [summary, transactions] = await Promise.all([
    getCredits(session),
    getCreditTransactions(session),
  ]);

  return <ProfileCredits summary={summary} transactions={transactions} username={username} />;
}