import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { createSavedSearch, getSavedSearches } from "@/services/saved-search.service";
import { createSavedSearchSchema } from "@/schemas/saved-search.schema";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

export async function GET() {
  const session = await getSession();
  if (!session || !session.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }

  try {
    const savedSearches = await getSavedSearches(session);
    return NextResponse.json(success(savedSearches));
  } catch (err) {
    logError("saved_search.list_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to list saved searches"),
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session || !session.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }

  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.SAVED_SEARCH.endpoint, RATE_LIMIT_CONFIGS.SAVED_SEARCH.config);
  if (rateLimited) return rateLimited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      failure("validation.failed", "Invalid JSON body"),
      { status: 422 },
    );
  }

  const parsed = createSavedSearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      failure("validation.failed", parsed.error.message),
      { status: 422 },
    );
  }

  try {
    const result = await createSavedSearch(session, {
      name: parsed.data.name,
      search_criteria: parsed.data.search_criteria,
      preferences: parsed.data.preferences,
      alert_frequency: parsed.data.alert_frequency,
    });
    return NextResponse.json(success(result), { status: 201 });
  } catch (err) {
    logError("saved_search.create_failed", {
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to create saved search"),
      { status: 500 },
    );
  }
}