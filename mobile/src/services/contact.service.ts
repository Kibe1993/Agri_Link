import { apiGet, apiPost } from "@/lib/api/api-client";
import { endpoints } from "@/lib/api/endpoints";
import type { ApiResult } from "@/lib/api/types";
import type { ContactPreferences } from "@/types/listing.types";

export async function contactSeller(
  listingId: string,
  contactMethod: "telephone" | "whatsapp",
): Promise<ApiResult<{ success: boolean }>> {
  return apiPost<{ success: boolean }>(endpoints.listingContact(listingId), {
    contact_method: contactMethod,
  });
}

export async function getContactPreferences(listingId: string): Promise<ApiResult<ContactPreferences>> {
  return apiGet<ContactPreferences>(`${endpoints.listing(listingId)}/contact-preferences`);
}