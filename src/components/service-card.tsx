import { Tag, MapPin } from "lucide-react";
import type { VerificationStatus } from "@/types/auth.types";
import { CardShell } from "@/components/cards/card-shell";
import { VerificationIndicator } from "@/components/ui/verification-indicator";
import styles from "./service-card.module.css";

export type ServiceCardData = {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  pricing_model: string;
  price: number | null;
  category: { id: string; name: string; slug: string } | null;
  provider: { id: string; full_name: string | null; profile_image_url: string | null } | null;
  service_offering_image: Array<{ image_url: string | null; is_primary: boolean; display_order: number }> | null;
};

type Props = {
  service: ServiceCardData;
  verification_status?: VerificationStatus;
};

export function ServiceCard({ service, verification_status }: Props) {
  const images = service.service_offering_image ?? [];
  const primaryImage = images.find((img) => img.is_primary) ?? images[0];
  const pricingLabel = service.pricing_model.replace(/_/g, " ");

  return (
    <CardShell
      href={`/services/${service.id}`}
      image={
        primaryImage?.image_url
          ? { src: primaryImage.image_url, alt: service.title }
          : null
      }
      aspectRatio="16 / 9"
    >
      {service.category && (
        <span className={styles.category}>
          <Tag className={styles.categoryIcon} aria-hidden="true" />
          {service.category.name}
        </span>
      )}
      <h3 className={styles.title}>{service.title}</h3>
      {service.description && (
        <p className={styles.description}>{service.description.slice(0, 120)}</p>
      )}
      <div className={styles.footer}>
        <span className={styles.pricing}>{pricingLabel}</span>
        {service.price != null && (
          <span className={styles.price}>KES {service.price.toLocaleString()}</span>
        )}
        {verification_status && (
          <VerificationIndicator status={verification_status} size="sm" showLabel={false} />
        )}
      </div>
      {service.provider && (
        <span className={styles.provider}>
          <MapPin className={styles.providerIcon} aria-hidden="true" />
          {service.provider.full_name ?? "Anonymous provider"}
        </span>
      )}
    </CardShell>
  );
}