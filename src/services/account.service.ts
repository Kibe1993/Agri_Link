import { clerkClient } from "@clerk/nextjs/server";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { deleteCloudinaryFolder } from "@/lib/cloudinary-upload";

export type DeleteAccountResult = {
  success: boolean;
  error?: string;
  details?: {
    cloudinaryDeleted: number;
    clerkDeleted: boolean;
    supabaseDeleted: boolean;
  };
};

export async function deleteAccount(profileId: string, clerkUserId: string): Promise<DeleteAccountResult> {
  const supabase = await getSupabaseServiceRole();

  const { count: paymentCount, error: paymentError } = await supabase
    .from("payment")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", profileId);

  if (paymentError) {
    return {
      success: false,
      error: `Failed to verify payment records: ${paymentError.message}. Account deletion aborted for safety.`,
    };
  }

  if (paymentCount && paymentCount > 0) {
    return {
      success: false,
      error: `Cannot delete account: ${paymentCount} payment record(s) exist. Financial records must be preserved for legal and audit purposes. Contact support to anonymize your account.`,
    };
  }

  let cloudinaryDeleted = 0;
  try {
    cloudinaryDeleted = await deleteCloudinaryFolder(`profile_${profileId}`);
  } catch (error) {
    console.error("[account.service] Cloudinary cleanup failed —", error);
  }

  try {
    cloudinaryDeleted += await deleteCloudinaryFolder(`listing_media_${profileId}`);
  } catch (error) {
    console.error("[account.service] Listing media Cloudinary cleanup failed —", error);
  }

  let supabaseDeleted = false;
  try {
    const { error: deleteError } = await supabase
      .from("profile")
      .delete()
      .eq("id", profileId);

    if (deleteError) {
      console.error("[account.service] Supabase profile deletion failed —", deleteError);
      return {
        success: false,
        error: `Failed to delete profile data: ${deleteError.message}`,
        details: { cloudinaryDeleted, clerkDeleted: false, supabaseDeleted: false },
      };
    }
    supabaseDeleted = true;
  } catch (error) {
    console.error("[account.service] Supabase deletion error —", error);
    return {
      success: false,
      error: "Failed to delete profile data from database.",
      details: { cloudinaryDeleted, clerkDeleted: false, supabaseDeleted: false },
    };
  }

  let clerkDeleted = false;
  try {
    const client = await clerkClient();
    await client.users.deleteUser(clerkUserId);
    clerkDeleted = true;
  } catch (error) {
    console.error("[account.service] Clerk user deletion failed —", error);
    return {
      success: false,
      error: "Failed to delete Clerk user account. Your profile data has been removed, but the auth account still exists. Please contact support to complete account deletion.",
      details: { cloudinaryDeleted, clerkDeleted: false, supabaseDeleted },
    };
  }

  return {
    success: true,
    details: { cloudinaryDeleted, clerkDeleted, supabaseDeleted },
  };
}