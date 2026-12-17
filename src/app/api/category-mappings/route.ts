import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { listMappings, createCategoryMapping } from "@/services/category-mapping.service";
import { createCategoryMappingSchema } from "@/schemas/unified-profile.schema";
import { safeErrorMessage, getErrorStatusCode } from "@/lib/safe-error";

export async function GET() {
  try {
    const mappings = await listMappings();
    return NextResponse.json({ mappings });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to list mappings");
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createCategoryMappingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed", details: parsed.error.issues }, { status: 422 });
  }

  try {
    const mapping = await createCategoryMapping(session, parsed.data);
    return NextResponse.json({ mapping }, { status: 201 });
  } catch (error) {
    const status = getErrorStatusCode(error, 500);
    const message = safeErrorMessage(error, "Failed to create mapping");
    return NextResponse.json({ error: message }, { status });
  }
}