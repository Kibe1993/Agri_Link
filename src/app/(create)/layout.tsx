import { redirect } from "next/navigation";
import { getSession } from "@/services/auth.service";

export default async function CreateLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.clerkUserId) redirect("/sign-in");

  return <>{children}</>;
}