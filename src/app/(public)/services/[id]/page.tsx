import { notFound } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, MapPin, Tag } from "lucide-react";
import { auth } from "@clerk/nextjs/server";
import { getSupabasePublic } from "@/lib/supabase/public";
import { ServiceEnquiryForm } from "@/components/service-enquiry-form";
import { MediaGallery } from "@/components/media-gallery";
import { ListingInteractionSection } from "@/components/interaction/listing-interaction-section";
import styles from "./page.module.css";

export default async function ServiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabasePublic();

  const { data: offering } = await supabase
    .from("service_offering")
    .select(`
      id,
      title,
      description,
      pricing_model,
      price,
      attributes,
      created_at,
      category:category_id ( id, name, slug ),
      provider:provider_profile_id (
        id,
        full_name,
        profile_image_url,
        locality,
        county:county_id ( name )
      ),
      service_offering_image ( id, image_url, is_primary, display_order )
    `)
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();

  if (!offering) notFound();

  const service = offering as {
    id: string;
    title: string;
    description: string | null;
    pricing_model: string;
    price: number | null;
    attributes: Record<string, unknown>;
    created_at: string;
    category: { id: string; name: string; slug: string } | null;
    provider: {
      id: string;
      full_name: string | null;
      profile_image_url: string | null;
      locality: string | null;
      county: { name: string } | null;
    } | null;
    service_offering_image: Array<{ id: string; image_url: string | null; is_primary: boolean; display_order: number }>;
  };

  const session = await auth();
  const isLoggedIn = Boolean(session?.userId);
  const isOwnService = service.provider?.id && session?.userId ? false : false;

  const { data: business } = service.provider
    ? await supabase
        .from("business_profile_public")
        .select("verification_status")
        .eq("profile_id", service.provider.id)
        .maybeSingle()
    : { data: null };

  const verificationStatus = (business as { verification_status: string } | null)?.verification_status ?? "unverified";

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <h1 className={styles.title}>{service.title}</h1>
          {service.category && (
            <Link href={`/services?category=${service.category.slug}`} className={styles.categoryLink}>
              <Tag className={styles.categoryIcon} />
              {service.category.name}
            </Link>
          )}
        </div>
        <span className={styles.pricingBadge}>{service.pricing_model.replace(/_/g, " ")}</span>
      </div>

      <div className={styles.images}>
        <MediaGallery entityType="service_offering" entityId={service.id} />
      </div>

      {service.description && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>About this service</h2>
          <p className={styles.description}>{service.description}</p>
        </section>
      )}

      {service.price != null && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Pricing</h2>
          <p className={styles.price}>KES {service.price.toLocaleString()}</p>
        </section>
      )}

      <ListingInteractionSection
        targetRef={{ category: "services", offeringId: service.id }}
        offeringVisible={true}
        slug={String(service.id)}
      />

      {service.provider && (
        <section className={styles.providerSection}>
          <h2 className={styles.sectionTitle}>Service provider</h2>
          <div className={styles.providerCard}>
            <Link href={`/sellers/${service.provider.id}`} className={styles.providerLink}>
              {service.provider.full_name ?? "Anonymous provider"}
            </Link>
            <div className={styles.providerMeta}>
              {service.provider.county?.name && (
                <span className={styles.metaItem}>
                  <MapPin className={styles.metaIcon} />
                  {service.provider.county.name}
                </span>
              )}
              {verificationStatus === "verified" && (
                <span className={styles.verifiedBadge}>
                  <ShieldCheck className={styles.metaIcon} />
                  Verified
                </span>
              )}
            </div>
            {verificationStatus !== "verified" && (
              <p className={styles.disclaimer}>
                This provider has not been verified. The platform does not certify competence.
              </p>
            )}
          </div>
        </section>
      )}

      {isLoggedIn && !isOwnService && service.provider && (
        <section className={styles.enquirySection}>
          <h2 className={styles.sectionTitle}>Make an enquiry</h2>
          <ServiceEnquiryForm serviceOfferingId={service.id} />
        </section>
      )}

      {!isLoggedIn && (
        <section className={styles.enquirySection}>
          <Link href={`/sign-in?redirect_url=/services/${id}`} className={styles.signInCta}>
            Sign in to enquire about this service
          </Link>
        </section>
      )}
    </div>
  );
}