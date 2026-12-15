import Link from "next/link";
import { MapPin, Tag } from "lucide-react";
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
};

export function ServiceCard({ service }: Props) {
  const images = service.service_offering_image ?? [];
  const primaryImage = images.find((img) => img.is_primary) ?? images[0];
  const pricingLabel = service.pricing_model.replace(/_/g, " ");

  return (
    <Link href={`/services/${service.id}`} className={styles.card}>
      {primaryImage?.image_url ? (
        <div className={styles.imageWrapper}>
          <img src={primaryImage.image_url} alt={service.title} className={styles.image} />
        </div>
      ) : (
        <div className={styles.imagePlaceholder} />
      )}
      <div className={styles.content}>
        <h3 className={styles.title}>{service.title}</h3>
        {service.category && (
          <span className={styles.category}>
            <Tag className={styles.categoryIcon} />
            {service.category.name}
          </span>
        )}
        {service.description && (
          <p className={styles.description}>{service.description.slice(0, 120)}</p>
        )}
        <div className={styles.footer}>
          <span className={styles.pricing}>{pricingLabel}</span>
          {service.price != null && (
            <span className={styles.price}>KES {service.price.toLocaleString()}</span>
          )}
        </div>
        {service.provider && (
          <span className={styles.provider}>
            <MapPin className={styles.providerIcon} />
            {service.provider.full_name ?? "Anonymous provider"}
          </span>
        )}
      </div>
    </Link>
  );
}