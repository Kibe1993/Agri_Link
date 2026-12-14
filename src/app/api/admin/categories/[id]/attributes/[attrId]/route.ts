import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { requirePermission } from "@/lib/permissions";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { updateAttributeSchema } from "@/schemas/category-attribute.schema";
import { success, failure } from "@/lib/errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attrId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  try {
    requirePermission(session, "admin:audit:trigger");
  } catch {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const { attrId } = await params;
  const body = await request.json();
  const parsed = updateAttributeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid attribute update"), { status: 422 });
  }

  const supabase = await getSupabaseServiceRole();
  const { data, error } = await supabase
    .from("category_attribute")
    .update(parsed.data)
    .eq("id", attrId)
    .select()
    .single();

  if (error) {
    return NextResponse.json(failure("internal.error", error.message), { status: 500 });
  }

  return NextResponse.json(success(data), { status: 200 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; attrId: string }> },
) {
  const session = await getSession();
  if (!session) return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  try {
    requirePermission(session, "admin:audit:trigger");
  } catch {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const { attrId } = await params;
  const supabase = await getSupabaseServiceRole();
  const { error } = await supabase
    .from("category_attribute")
    .update({ is_active: false })
    .eq("id", attrId);

  if (error) {
    return NextResponse.json(failure("internal.error", error.message), { status: 500 });
  }

  return NextResponse.json(success({ deactivated: true }), { status: 200 });
}