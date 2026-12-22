import type { ListingSummary } from "@/types/search.types";
import type { VerificationStatus } from "@/types/auth.types";
import { ProduceCard } from "@/components/cards/produce-card";
import { ProductsCard } from "@/components/cards/products-card";
import { ServiceCard, type ServiceCardData } from "@/components/service-card";
import {
  InstitutionalOfferingCard,
  type InstitutionalOfferingCardData,
} from "@/components/institutional-offering-card";

export type ListingType = "produce" | "products" | "services" | "institutional";

type ProduceListing = ListingSummary & {
  card_type?: "produce";
  verification_status?: VerificationStatus;
  quantity_available?: number | null;
  quantity_unit?: string | null;
};

type ProductsListing = ListingSummary & {
  card_type: "products";
  verification_status?: VerificationStatus;
};

type ServiceListing = ServiceCardData & {
  card_type: "services";
  verification_status?: VerificationStatus;
};

type InstitutionalListing = InstitutionalOfferingCardData & {
  card_type: "institutional";
  verification_status?: VerificationStatus;
};

export type DispatchableListing =
  | ProduceListing
  | ProductsListing
  | ServiceListing
  | InstitutionalListing;

type ListingCardDispatcherProps = {
  listing: DispatchableListing;
  initialIsFavorited?: boolean;
};

export function ListingCardDispatcher({ listing, initialIsFavorited }: ListingCardDispatcherProps) {
  if (listing.card_type === "products") {
    return <ProductsCard listing={listing} initialIsFavorited={initialIsFavorited} />;
  }
  if (listing.card_type === "services") {
    return (
      <ServiceCard
        service={listing}
        verification_status={listing.verification_status}
      />
    );
  }
  if (listing.card_type === "institutional") {
    return (
      <InstitutionalOfferingCard
        offering={listing}
        verification_status={listing.verification_status}
      />
    );
  }
  return <ProduceCard listing={listing} initialIsFavorited={initialIsFavorited} />;
}