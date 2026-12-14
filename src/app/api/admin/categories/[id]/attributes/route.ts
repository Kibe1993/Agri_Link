import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { hasPermission, requirePermission } from "@/lib/permissions";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { createAttributeSchema } from "@/schemas/category-attribute.schema";
import { success, failure } from "@/lib/errors";
import { logError } from "@/lib/logger";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  if (!hasPermission(session, "admin:audit:read")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const { id } = await params;
  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category_attribute")
    .select("*")
    .eq("category_id", id)
    .order("sort_order", { ascending: true });

  if (error) {
    return NextResponse.json(failure("internal.error", error.message), { status: 500 });
  }

  return NextResponse.json(success(data ?? []), { status: 200 });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  try {
    requirePermission(session, "admin:audit:trigger");
  } catch {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const { id } = await params;
  const body = await request.json();
  const parsed = createAttributeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid attribute input"), { status: 422 });
  }

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category_attribute")
    .insert({ ...parsed.data, category_id: id })
    .select()
    .single();

  if (error) {
    logError("category.attribute.create_failed", { error: error.message });
    return NextResponse.json(failure("internal.error", error.message), { status: 500 });
  }

  return NextResponse.json(success(data), { status: 201 });
}