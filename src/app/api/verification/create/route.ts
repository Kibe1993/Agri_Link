import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createSubmission, submitSubmission, getMySubmissions } from "@/services/verification.service";
import { createVerificationSubmissionSchema } from "@/schemas/verification.schema";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    request,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.endpoint,
    RATE_LIMIT_CONFIGS.LISTING_CREATE.config,
  );
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createVerificationSubmissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.issues },
      { status: 422 },
    );
  }

  try {
    const existingSubmissions = await getMySubmissions(session);
    const hasPending = existingSubmissions.some(
      (s) => s.status === "draft" || s.status === "submitted" || s.status === "under_review",
    );
    if (hasPending) {
      return NextResponse.json(
        { error: "A pending verification submission already exists" },
        { status: 409 },
      );
    }

    const submission = await createSubmission(session, parsed.data);
    const submitted = await submitSubmission(session, submission.id);
    return NextResponse.json({ submission: submitted }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error);
    const message = safeErrorMessage(error, "Failed to create verification submission");
    return NextResponse.json({ error: message }, { status });
  }
}