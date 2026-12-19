import { type NextRequest, NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { getSession } from "@/services/auth.service";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { uploadToCloudinary } from "@/lib/cloudinary-upload";
import { ALLOWED_MIME_TYPES, SIZE_LIMITS } from "@/types/media.types";
import { enforceRateLimit, RATE_LIMIT_CONFIGS } from "@/lib/rate-limit-middleware";

const MAX_IMAGE_SIZE = SIZE_LIMITS.image;

export async function POST(request: NextRequest): Promise<NextResponse> {
  const rateLimited = await enforceRateLimit(request, RATE_LIMIT_CONFIGS.IMAGE_UPLOAD.endpoint, RATE_LIMIT_CONFIGS.IMAGE_UPLOAD.config);
  if (rateLimited) return rateLimited;

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!ALLOWED_MIME_TYPES.image.includes(file.type)) {
    return NextResponse.json({ error: "Only JPEG, PNG, and WebP images are allowed" }, { status: 422 });
  }

  if (file.size > MAX_IMAGE_SIZE) {
    return NextResponse.json({ error: "Image size exceeds the 5MB limit" }, { status: 422 });
  }

  try {
    const folder = `profile_${session.profile?.id ?? "unknown"}`;
    const result = await uploadToCloudinary(file, file.name, folder);

    if (session.profile?.id) {
      const supabase = await getSupabaseServiceRole();
      const { error: dbError } = await supabase
        .from("profile")
        .update({ profile_image_url: result.secure_url })
        .eq("id", session.profile.id);
      if (dbError) {
        console.error("[profile/image/upload] Failed to save image URL to profile —", dbError);
      }
    }

    try {
      const client = await clerkClient();
      await client.users.updateUserProfileImage(session.clerkUserId, { file });
    } catch (clerkError) {
      console.warn("[profile/image/upload] Failed to sync Clerk avatar —", clerkError);
    }

    return NextResponse.json({
      profileImageUrl: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      bytes: result.bytes,
    }, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to upload image";
    console.error("[profile/image/upload]", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}