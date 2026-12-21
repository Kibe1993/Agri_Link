import { notFound } from "next/navigation";
import { BadgeCheck, Mail, Phone, Globe, MapPin } from "lucide-react";
import { getSupabasePublic } from "@/lib/supabase/public";
import { PageHeader } from "@/components/ui/page-header";
import { InstitutionalOfferingCard } from "@/components/institutional-offering-card";
import { ListingInteractionSection } from "@/components/interaction/listing-interaction-section";
import styles from "./page.module.css";

export default async function InstitutionProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await getSupabasePublic();

  const { data: institution } = await supabase
    .from("organisation")
    .select("*")
    .eq("id", id)
    .eq("status", "active")
    .maybeSingle();

  if (!institution) notFound();

  const inst = institution as {
    id: string;
    name: string;
    organisation_type: string;
    description: string | null;
    email: string | null;
    phone: string | null;
    website: string | null;
    location_text: string | null;
    logo_url: string | null;
    verification_status: string;
    registration_number: string | null;
  };

  const { data: offerings } = await supabase
    .from("institutional_offering")
    .select(`
      id,
      title,
      slug,
      description,
      offering_type,
      organisation_id,
      application_method,
      external_application_url,
      loan_amount_min,
      loan_amount_max,
      interest_rate_min,
      interest_rate_max
    `)
    .eq("organisation_id", id)
    .eq("status", "active")
    .eq("moderation_status", "approved")
    .order("created_at", { ascending: false });

  const offeringsList = (offerings ?? []) as Array<{
    id: string;
    title: string;
    slug: string;
    description: string | null;
    offering_type: string;
    organisation_id: string;
    application_method: string;
    external_application_url: string | null;
    loan_amount_min: number | null;
    loan_amount_max: number | null;
    interest_rate_min: number | null;
    interest_rate_max: number | null;
  }>;

  return (
    <div className={styles.page}>
      <PageHeader title={inst.name} description={inst.organisation_type.replace(/_/g, " ")} />

      <div className={styles.profile}>
        <div className={styles.header}>
          {inst.verification_status === "verified" && (
            <span className={styles.verifiedBadge}>
              <BadgeCheck className={styles.verifiedIcon} />
              Verified
            </span>
          )}
          {inst.verification_status !== "verified" && (
            <span className={styles.unverifiedBadge}>Not verified</span>
          )}
        </div>

        {inst.description && (
          <p className={styles.description}>{inst.description}</p>
        )}

        <div className={styles.contactInfo}>
          {inst.email && (
            <span className={styles.contactItem}>
              <Mail className={styles.contactIcon} />
              {inst.email}
            </span>
          )}
          {inst.phone && (
            <span className={styles.contactItem}>
              <Phone className={styles.contactIcon} />
              {inst.phone}
            </span>
          )}
          {inst.website && (
            <a href={inst.website} className={styles.contactLink} target="_blank" rel="noopener noreferrer">
              <Globe className={styles.contactIcon} />
              {inst.website}
            </a>
          )}
          {inst.location_text && (
            <span className={styles.contactItem}>
              <MapPin className={styles.contactIcon} />
              {inst.location_text}
            </span>
          )}
        </div>

        {inst.registration_number && (
          <span className={styles.registration}>
            Registration: {inst.registration_number}
          </span>
        )}
      </div>

      <section className={styles.offeringsSection}>
        <h2 className={styles.sectionTitle}>Published offerings</h2>
        {offeringsList.length === 0 ? (
          <p className={styles.noOfferings}>This institution has no published offerings yet.</p>
        ) : (
          <div className={styles.grid}>
            {offeringsList.map((offering) => (
              <div key={offering.id} className={styles.offeringWrapper}>
                <InstitutionalOfferingCard offering={offering} />
                <ListingInteractionSection
                  targetRef={{ category: "institutions", offeringId: offering.id }}
                  offeringVisible={true}
                  slug={offering.slug ?? String(offering.id)}
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}