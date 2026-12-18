import { NextResponse } from "next/server";
import { getCounties } from "@/services/profile.service";

export async function GET() {
  try {
    const counties = await getCounties();
    return NextResponse.json({ counties });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch counties";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}