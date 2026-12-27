import { NextResponse } from "next/server";
import { getCategoryTree } from "@/services/category.service";

/** M6: GET /api/categories/tree — returns category tree with attributes */
export async function GET() {
  try {
    const tree = await getCategoryTree();
    return NextResponse.json({ tree });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch category tree";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export const dynamic = "force-dynamic";