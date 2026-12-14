import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import {
  updateSavedSearch,
  deleteSavedSearch,
  pauseSavedSearch,
  resumeSavedSearch,
} from "@/services/saved-search.service";
import { updateSavedSearchSchema } from "@/schemas/saved-search.schema";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || !session.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }

  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      failure("validation.failed", "Invalid JSON body"),
      { status: 422 },
    );
  }

  const parsed = updateSavedSearchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      failure("validation.failed", parsed.error.message),
      { status: 422 },
    );
  }

  try {
    if (parsed.data.is_paused === true) {
      const result = await pauseSavedSearch(session, id);
      return NextResponse.json(success(result));
    }
    if (parsed.data.is_paused === false) {
      const result = await resumeSavedSearch(session, id);
      return NextResponse.json(success(result));
    }
    const result = await updateSavedSearch(session, id, parsed.data);
    return NextResponse.json(success(result));
  } catch (err) {
    logError("saved_search.update_failed", {
      id,
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to update saved search"),
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || !session.profile) {
    return NextResponse.json(
      failure("auth.unauthorized", "Authentication required"),
      { status: 401 },
    );
  }

  const { id } = await params;

  try {
    await deleteSavedSearch(session, id);
    return NextResponse.json(success({ deleted: true }));
  } catch (err) {
    logError("saved_search.delete_failed", {
      id,
      error: err instanceof Error ? err.message : "unknown",
    });
    return NextResponse.json(
      failure("internal.error", "Failed to delete saved search"),
      { status: 500 },
    );
  }
}