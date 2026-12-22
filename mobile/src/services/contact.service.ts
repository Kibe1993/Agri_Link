import { apiGet, apiPost } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { ContactPreferences } from "@/types/listing.types";

export async function contactSeller(
  listingId: string,
  message: string,
  preferredChannel: "telephone" | "whatsapp" = "telephone",
): Promise<ApiResult<{ sent: boolean; channel: string }>> {
  if (!message || message.trim().length === 0) {
    return {
      ok: false,
      data: null,
      error: {
        code: "validation.failed",
        message: "Message is required",
        statusCode: 422,
      },
    };
  }
  return apiPost<{ sent: boolean; channel: string }>(endpoints.listingContact(listingId), {
    message,
    preferred_channel: preferredChannel,
  });
}

export async function getContactPreferences(listingId: string): Promise<ApiResult<ContactPreferences>> {
  return apiGet<ContactPreferences>(`${endpoints.listing(listingId)}/contact-preferences`);
}