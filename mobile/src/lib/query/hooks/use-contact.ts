import { useMutation } from "@tanstack/react-query";
import { contactSeller } from "@/services/contact.service";

export function useContactSeller() {
  return useMutation({
    mutationFn: async ({
      listingId,
      contactMethod,
    }: {
      listingId: string;
      contactMethod: "telephone" | "whatsapp";
    }) => {
      const result = await contactSeller(listingId, contactMethod);
      if (!result.ok || !result.data) {
        throw new Error(result.error?.message ?? "Failed to record contact");
      }
      return result.data;
    },
  });
}