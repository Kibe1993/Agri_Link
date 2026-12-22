import type { ListingSummary } from "@/types/search.types";
import type { VerificationStatus } from "@/types/auth.types";
import { ListingCardDispatcher } from "@/components/cards/listing-card-dispatcher";

type Props = {
  listing:
    | (ListingSummary & {
        card_type?: "produce";
        verification_status?: VerificationStatus;
        quantity_available?: number | null;
        quantity_unit?: string | null;
      })
    | (ListingSummary & {
        card_type: "products";
        verification_status?: VerificationStatus;
      });
  initialIsFavorited?: boolean;
};

export function ListingCard({ listing, initialIsFavorited }: Props) {
  return <ListingCardDispatcher listing={listing} initialIsFavorited={initialIsFavorited} />;
}