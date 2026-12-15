import Link from "next/link";
import { Building2, BadgeCheck } from "lucide-react";
import { getSupabasePublic } from "@/lib/supabase/public";
import { PageHeader } from "@/components/ui/page-header";
import styles from "./page.module.css";

const INSTITUTION_TYPES = [
  { value: "sacco", label: "SACCO" },
  { value: "bank", label: "Bank" },
  { value: "microfinance", label: "Microfinance" },
  { value: "insurance", label: "Insurance" },
  { value: "cooperative", label: "Cooperative" },
  { value: "development_organisation", label: "Development Organisation" },
  { value: "programme", label: "Programme" },
];

export default async function InstitutionsMarketplacePage() {
  const supabase = await getSupabasePublic();

  const { data: institutions } = await supabase
    .from("organisation")
    .select(`
      id,
      name,
      slug,
      organisation_type,
      description,
      location_text,
      verification_status,
      logo_url
    `)
    .eq("status", "active")
    .in("organisation_type", [
      "sacco",
      "bank",
      "microfinance",
      "insurance",
      "cooperative",
      "development_organisation",
      "programme",
    ])
    .order("name");

  const institutionsList = (institutions ?? []) as Array<{
    id: string;
    name: string;
    slug: string;
    organisation_type: string;
    description: string | null;
    location_text: string | null;
    verification_status: string;
    logo_url: string | null;
  }>;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Institutions"
        description="Discover financial institutions, cooperatives, and development organisations."
      />

      <div className={styles.filters}>
        {INSTITUTION_TYPES.map((type) => (
          <Link
            key={type.value}
            href={`/institutions?type=${type.value}`}
            className={styles.filterTag}
          >
            {type.label}
          </Link>
        ))}
      </div>

      {institutionsList.length === 0 ? (
        <div className={styles.emptyState}>
          <Building2 className={styles.emptyIcon} />
          <h2 className={styles.emptyTitle}>No institutions registered yet</h2>
          <p className={styles.emptyText}>
            Financial institutions and cooperatives will appear here once they join Agrilink.
          </p>
        </div>
      ) : (
        <div className={styles.grid}>
          {institutionsList.map((inst) => (
            <Link key={inst.id} href={`/institutions/${inst.id}`} className={styles.card}>
              <div className={styles.cardHeader}>
                <Building2 className={styles.cardIcon} />
                {inst.verification_status === "verified" && (
                  <BadgeCheck className={styles.verifiedIcon} />
                )}
              </div>
              <div className={styles.cardBody}>
                <h3 className={styles.cardTitle}>{inst.name}</h3>
                <span className={styles.cardType}>
                  {inst.organisation_type.replace(/_/g, " ")}
                </span>
                {inst.description && (
                  <p className={styles.cardDescription}>
                    {inst.description.slice(0, 120)}
                  </p>
                )}
                {inst.location_text && (
                  <span className={styles.cardLocation}>{inst.location_text}</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}