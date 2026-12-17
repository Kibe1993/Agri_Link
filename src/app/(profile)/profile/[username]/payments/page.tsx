import { getSession } from "@/services/auth.service";
import { getSellerPayments } from "@/services/payment.service";
import { ProfilePayments } from "@/components/profile/profile-payments";
import { notFound, redirect } from "next/navigation";

export default async function ProfilePaymentsPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.profile?.username !== username) notFound();

  const payments = await getSellerPayments(session);
  return <ProfilePayments payments={payments} />;
}