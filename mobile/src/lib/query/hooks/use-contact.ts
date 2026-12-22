import { useMutation, useQueryClient } from "@tanstack/react-query";
import { contactSeller } from "@/services/contact.service";

export function useContactSeller() {
  return useMutation({
    mutationFn: async ({
      listingId,
      message,
      preferredChannel,
    }: {
      listingId: string;
      message: string;
      preferredChannel?: "telephone" | "whatsapp";
    }) => {
      const result = await contactSeller(listingId, message, preferredChannel ?? "telephone");
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to send message");
      }
      return result.data;
    },
  });
}