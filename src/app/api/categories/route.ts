import { NextResponse } from "next/server";
import { getCategoryTree } from "@/services/category.service";

export async function GET() {
  try {
    const categories = await getCategoryTree();
    return NextResponse.json({ categories });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch categories";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}