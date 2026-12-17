import { redirect } from "next/navigation";
import { getSession } from "@/services/auth.service";
import { CreateShell } from "@/components/shell/create-shell";

export default async function CreateLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.clerkUserId) redirect("/sign-in");

  return <CreateShell>{children}</CreateShell>;
}