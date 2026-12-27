import { type NextRequest, NextResponse } from "next/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { logInfo, logError } from "@/lib/logger";
import { verifyCronAuth } from "@/lib/cron-auth";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;

  if (!verifyCronAuth(authHeader, cronSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = await getSupabaseServiceRole();
    const nowIso = new Date().toISOString();

    const { data: expiredInvitations, error } = await supabase
      .from("organisation_invitation")
      .select("id, invitee_email, organisation_id")
      .eq("status", "pending")
      .lt("expires_at", nowIso);

    if (error) {
      logError("cron.expire_invitations.query_failed", { error: error.message });
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const results: Array<{ invitationId: string; expired: boolean }> = [];

    if (expiredInvitations) {
      for (const invitation of expiredInvitations as Array<{ id: string; invitee_email: string | null; organisation_id: string }>) {
        const { error: updateError } = await supabase
          .from("organisation_invitation")
          .update({ status: "expired" })
          .eq("id", invitation.id);

        if (updateError) {
          logError("cron.expire_invitations.update_failed", {
            invitation_id: invitation.id,
            error: updateError.message,
          });
          results.push({ invitationId: invitation.id, expired: false });
        } else {
          results.push({ invitationId: invitation.id, expired: true });
        }
      }
    }

    logInfo("cron.expire_invitations.completed", {
      invitations_expired: results.filter((r) => r.expired).length,
    });

    return NextResponse.json(
      { invitationsExpired: results.filter((r) => r.expired).length, results },
      { status: 200 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Expire invitations cron failed";
    logError("cron.expire_invitations.fatal", { error: message });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}