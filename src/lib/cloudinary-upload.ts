import { createHmac, randomUUID } from "node:crypto";
import { getEnv } from "@/lib/env";

type CloudinaryUploadResult = {
  secure_url: string;
  public_id: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
};

export async function uploadToCloudinary(
  file: Blob,
  filename: string,
  folder = "profile_images",
): Promise<CloudinaryUploadResult> {
  const env = getEnv();
  const cloudName = env.CLOUDINARY_CLOUD_NAME;
  const apiKey = env.CLOUDINARY_API_KEY;
  const apiSecret = env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials not configured (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET required)");
  }

  const ext = filename.lastIndexOf(".") >= 0 ? filename.slice(filename.lastIndexOf(".") + 1).toLowerCase() : "jpg";
  const publicId = `${folder}/${randomUUID()}.${ext}`;
  const timestamp = Math.floor(Date.now() / 1000);

  const signature = createHmac("sha1", apiSecret)
    .update(`folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`)
    .digest("hex");

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", apiKey);
  formData.append("timestamp", String(timestamp));
  formData.append("signature", signature);
  formData.append("folder", folder);
  formData.append("public_id", publicId);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: formData },
  );

  if (!response.ok) {
    const errorText = await response.text().catch(() => "Unknown error");
    throw new Error(`Cloudinary upload failed (${response.status}): ${errorText}`);
  }

  return (await response.json()) as CloudinaryUploadResult;
}