import { type NextRequest, NextResponse } from "next/server";
import { getWeights, updateWeights } from "@/services/recommendation-weight.service";
import { weightUpdateArraySchema } from "@/schemas/recommendation.schema";
import { getSession } from "@/services/auth.service";
import { hasPermission } from "@/lib/permissions";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:read")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  try {
    const weights = await getWeights();
    return NextResponse.json(success(weights), { status: 200 });
  } catch (err) {
    logError("recommendation.weights_read_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to load weights"), { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:trigger")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const body = await request.json();
  const parsed = weightUpdateArraySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid weight update — weights must sum to 100"), { status: 422 });
  }

  try {
    const weights = await updateWeights(parsed.data, session.clerkUserId);
    return NextResponse.json(success(weights), { status: 200 });
  } catch (err) {
    logError("recommendation.weights_update_failed", { error: err instanceof Error ? err.message : "unknown" });
    return NextResponse.json(failure("internal.error", "Failed to update weights"), { status: 500 });
  }
}