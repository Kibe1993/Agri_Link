import { v2 as cloudinary } from "cloudinary";
import { getEnv } from "@/lib/env";

type CloudinaryUploadResult = {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
};

let configured = false;

function ensureConfigured(): void {
  if (configured) return;
  const env = getEnv();
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary credentials not configured (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET required)",
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
  configured = true;
}

export async function uploadToCloudinary(
  file: Blob,
  filename: string,
  folder = "profile_images",
): Promise<CloudinaryUploadResult> {
  ensureConfigured();

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext =
    filename.lastIndexOf(".") >= 0
      ? filename.slice(filename.lastIndexOf(".") + 1).toLowerCase()
      : "jpg";
  const publicId = `${folder}/${crypto.randomUUID()}.${ext}`;

  const result = await cloudinary.uploader.upload(buffer, {
    folder,
    public_id: publicId,
    resource_type: "image",
  });

  return {
    secure_url: result.secure_url,
    public_id: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
    bytes: result.bytes,
  };
}
export async function deleteFromCloudinary(publicId: string): Promise<boolean> {
  ensureConfigured();
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result.result === "ok";
  } catch (error) {
    console.error("[cloudinary] Failed to delete asset —", error);
    return false;
  }
}

export async function deleteCloudinaryFolder(folderPrefix: string): Promise<number> {
  ensureConfigured();
  try {
    const result = await cloudinary.api.delete_resources_by_prefix(folderPrefix);
    const deletedCount = Object.keys(result.deleted ?? {}).length;
    return deletedCount;
  } catch (error) {
    console.error("[cloudinary] Failed to delete folder —", error);
    return 0;
  }
}