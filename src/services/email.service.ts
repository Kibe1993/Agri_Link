import { Resend } from "resend";
import type { NotificationType } from "@/types/notification.types";

type SendEmailInput = {
  profileId: string;
  title: string;
  message: string;
  type: NotificationType;
  relatedEntityId?: string;
};

export async function sendEmailNotification(input: SendEmailInput): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  const fromEmail = process.env.NEXT_PUBLIC_APP_URL
    ? `notifications@${new URL(process.env.NEXT_PUBLIC_APP_URL).hostname}`
    : "notifications@agrilink.com";

  const supabase = await (await import("@/lib/supabase/service-role")).getSupabaseServiceRole();
  const { data: profile } = await supabase
    .from("profile")
    .select("email")
    .eq("id", input.profileId)
    .maybeSingle();

  const email = (profile as { email: string | null } | null)?.email;
  if (!email) return;

  const resend = new Resend(apiKey);
  await resend.emails.send({
    from: fromEmail,
    to: email,
    subject: input.title,
    text: input.message,
  });
}