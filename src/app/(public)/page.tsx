import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Sprout,
  ShoppingCart,
  Briefcase,
  Landmark,
  ShieldCheck,
  MapPin,
  PackageSearch,
  Users,
  Store,
  Wrench,
  Building2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getCategoryTree } from "@/services/category.service";
import { getCategoryImage } from "@/lib/category-images";
import { getRecentListings } from "@/services/search.service";
import { getSession } from "@/services/auth.service";
import { getFavoritedListingIds } from "@/services/favorite.service";

import { getSupabasePublicSafe } from "@/lib/supabase/public";
import { ListingCard } from "@/components/listing-card";
import { ServiceCard, type ServiceCardData } from "@/components/service-card";
import {
  InstitutionalOfferingCard,
  type InstitutionalOfferingCardData,
} from "@/components/institutional-offering-card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RecommendationSection } from "@/components/recommendations/recommendation-section";
import { routes } from "@/lib/routes";
import { getRecommendations } from "@/services/recommendation.service";
import type { CategoryTreeNode } from "@/types/category.types";
import type { ListingSummary } from "@/types/search.types";
import type { RecommendationItem } from "@/types/recommendation.types";
import styles from "./page.module.css";

type MarketArea = {
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
  count: number;
};

export default async function HomePage() {
  const supabase = await getSupabasePublicSafe();

  const emptyQueryResult = {
    data: null,
    count: 0,
    error: null,
    status: 0,
    statusText: "",
  } as never;

  const [
    categoryTreeResult,
    recentListingsResult,
    produceCountResult,
    productsCountResult,
    serviceCountResult,
    financeCountResult,
    servicesResult,
    financeResult,
  ] = await Promise.allSettled([
    getCategoryTree(),
    getRecentListings(8),
    supabase !== null
      ? supabase.rpc("search_listings", {
          p_listing_type: "produce",
          p_page_size: 1,
        })
      : Promise.resolve(emptyQueryResult),
    supabase !== null
      ? supabase.rpc("search_listings", {
          p_listing_type: "products",
          p_page_size: 1,
        })
      : Promise.resolve(emptyQueryResult),
    supabase !== null
      ? supabase
          .from("service_offering")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
      : Promise.resolve(emptyQueryResult),
    supabase !== null
      ? supabase
          .from("institutional_offering")
          .select("id", { count: "exact", head: true })
          .eq("status", "active")
      : Promise.resolve(emptyQueryResult),
    supabase !== null
      ? supabase
          .from("service_offering")
          .select(
            `
            id,
            title,
            slug,
            description,
            pricing_model,
            price,
            category:category_id ( id, name, slug ),
            provider:provider_profile_id ( id, full_name, profile_image_url ),
            service_offering_image!left ( image_url, is_primary, display_order )
          `,
          )
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(4)
      : Promise.resolve(emptyQueryResult),
    supabase !== null
      ? supabase
          .from("institutional_offering")
          .select(
            `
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
          `,
          )
          .eq("status", "active")
          .eq("moderation_status", "approved")
          .order("created_at", { ascending: false })
          .limit(4)
      : Promise.resolve(emptyQueryResult),
  ]);

  const categoryTree =
    categoryTreeResult.status === "fulfilled"
      ? (categoryTreeResult.value as CategoryTreeNode[])
      : [];
  const recentListings =
    recentListingsResult.status === "fulfilled"
      ? recentListingsResult.value
      : [];

  const mainCategories = (categoryTree as CategoryTreeNode[]).filter(
    (c) => c.parent_id === null,
  );
  const featuredListings = recentListings
    .filter((l: ListingSummary) => l.is_featured)
    .slice(0, 4);
  const otherListings = recentListings
    .filter((l: ListingSummary) => !l.is_featured)
    .slice(0, 4);

  const favSession = await getSession().catch(() => null);
  const favoritedIds = favSession ? await getFavoritedListingIds(favSession).catch(() => new Set<string>()) : new Set<string>();

  let personalizedRecommendations: RecommendationItem[] = [];
  if (favSession?.profile?.id) {
    const recResult = await getRecommendations({
      buyerProfileId: favSession.profile.id,
      limit: 4,
    }).catch(() => null);
    if (recResult) {
      personalizedRecommendations = recResult.recommendations;
    }
  }

  const produceCount =
    produceCountResult.status === "fulfilled"
      ? ((produceCountResult.value.data as { total?: number } | null)?.total ??
        0)
      : 0;
  const productsCount =
    productsCountResult.status === "fulfilled"
      ? ((productsCountResult.value.data as { total?: number } | null)?.total ??
        0)
      : 0;
  const serviceCount =
    serviceCountResult.status === "fulfilled"
      ? (serviceCountResult.value.count ?? 0)
      : 0;
  const financeCount =
    financeCountResult.status === "fulfilled"
      ? (financeCountResult.value.count ?? 0)
      : 0;

  const services =
    servicesResult.status === "fulfilled"
      ? ((servicesResult.value.data ?? []) as ServiceCardData[])
      : [];
  const financeOfferings =
    financeResult.status === "fulfilled"
      ? ((financeResult.value.data ?? []) as InstitutionalOfferingCardData[])
      : [];

  const areas: MarketArea[] = [
    {
      name: "Produce",
      description:
        "Fresh agricultural produce — crops, livestock, poultry, and eggs from Kenyan farmers.",
      href: routes.PRODUCE,
      icon: Sprout,
      count: produceCount,
    },
    {
      name: "Products",
      description:
        "Farm equipment, inputs, tools, and machinery for your agricultural operations.",
      href: routes.PRODUCTS,
      icon: ShoppingCart,
      count: productsCount,
    },
    {
      name: "Services",
      description:
        "Professional agricultural services — consulting, veterinary, training, and more.",
      href: "/services",
      icon: Briefcase,
      count: serviceCount,
    },
    {
      name: "Finance",
      description:
        "Loans, savings, insurance, and grant programmes from verified institutions.",
      href: "/finance",
      icon: Landmark,
      count: financeCount,
    },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}>
            Agricultural marketplace for Kenya
          </span>
          <h1 className={styles.heroTitle}>
            Where Agriculture
            <br />
            Meets Opportunity.
          </h1>
          <p className={styles.heroSubtitle}>
            Kenya&apos;s premier agricultural marketplace. Connecting farmers,
            buyers, suppliers, and institutions across all 47 counties. Buy,
            sell, and grow.
          </p>
          <div className={styles.heroActions}>
            <Link href={routes.MARKETPLACE} className={styles.heroBtnPrimary}>
              Browse marketplace
              <ArrowRight className={styles.inlineIcon} aria-hidden="true" />
            </Link>
            <Link href={routes.CREATE} className={styles.heroBtnSecondary}>
              Post a listing
            </Link>
          </div>
        </div>
        <div className={styles.heroImage}>
          <Image
            src="/hero1.jpg"
            alt="Kenyan farmers bringing agricultural products to market"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className={styles.heroImg}
          />
          <div className={styles.heroOverlay} aria-hidden="true" />
        </div>
      </section>

      <section className={styles.trustSection}>
        <div className={styles.trustInner}>
          <div className={styles.trustItem}>
            <ShieldCheck className={styles.trustIcon} aria-hidden="true" />
            <span className={styles.trustText}>
              Verified sellers across Kenya
            </span>
          </div>
          <div className={styles.trustDivider} />
          <div className={styles.trustItem}>
            <MapPin className={styles.trustIcon} aria-hidden="true" />
            <span className={styles.trustText}>All 47 counties covered</span>
          </div>
          <div className={styles.trustDivider} />
          <div className={styles.trustItem}>
            <Sprout className={styles.trustIcon} aria-hidden="true" />
            <span className={styles.trustText}>Farm to market, directly</span>
          </div>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Marketplace areas</h2>
        </div>
        <div className={styles.areasGrid}>
          {areas.map((area) => {
            const Icon = area.icon;
            return (
              <Link
                key={area.name}
                href={area.href}
                className={styles.areaCard}
              >
                <div className={styles.areaIconWrap}>
                  <Icon className={styles.areaIcon} aria-hidden="true" />
                </div>
                <h3 className={styles.areaName}>{area.name}</h3>
                <p className={styles.areaDescription}>{area.description}</p>
                <p className={styles.areaCount}>
                  {area.count} {area.count === 1 ? "listing" : "listings"}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Browse by category</h2>
          <Link href="/marketplace" className={styles.seeAll}>
            View all categories
          </Link>
        </div>
        <div className={styles.categoryGrid}>
          {mainCategories.slice(0, 6).map((cat, index) => {
            const categoryImageSrc = getCategoryImage(cat.slug);
            const categoryHref =
              cat.listing_type === "produce"
                ? `/produce?category=${cat.id}`
                : cat.listing_type === "products"
                  ? `/products?category=${cat.id}`
                  : `/marketplace?category=${cat.id}`;
            return (
              <Link
                key={cat.id}
                href={categoryHref}
                className={styles.categoryTile}
              >
                {categoryImageSrc && (
                  <Image
                    src={categoryImageSrc}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    className={styles.categoryImage}
                    priority={index === 0}
                    loading={index === 0 ? undefined : "lazy"}
                  />
                )}
                <div className={styles.categoryOverlay} aria-hidden="true" />
                <div className={styles.categoryInfo}>
                  <span className={styles.categoryName}>{cat.name}</span>
                  <span className={styles.categoryCount}>
                    {cat.subcategories.length} subcategories
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {featuredListings.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Featured listings</h2>
            <Link href="/marketplace" className={styles.seeAll}>
              See all
            </Link>
          </div>
          <div className={styles.listingGrid}>
            {featuredListings.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} initialIsFavorited={favoritedIds.has(listing.id)} />
            ))}
          </div>
        </section>
      )}

      {otherListings.length > 0 && (
        <section className={styles.section}>
          <div className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>Recently added</h2>
            <Link href="/marketplace" className={styles.seeAll}>
              See all
            </Link>
          </div>
          <div className={styles.listingGrid}>
            {otherListings.map((listing: ListingSummary) => (
              <ListingCard key={listing.id} listing={listing} initialIsFavorited={favoritedIds.has(listing.id)} />
            ))}
          </div>
        </section>
      )}

      {personalizedRecommendations.length > 0 && (
        <RecommendationSection
          recommendations={personalizedRecommendations}
          title="Recommended for you"
          seeAllHref="/marketplace"
        />
      )}

      {recentListings.length === 0 && (
        <section className={styles.section}>
          <EmptyState
            icon={PackageSearch}
            title="No listings yet"
            message="Be the first to list your agricultural products on Agrilink."
            action={
              <Button
                as="link"
                href={routes.CREATE}
                variant="primary"
                size="md"
              >
                List your first product
              </Button>
            }
          />
        </section>
      )}

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Services highlights</h2>
          <Link href="/services" className={styles.seeAll}>
            See all
          </Link>
        </div>
        {services.length > 0 ? (
          <div className={styles.cardGrid}>
            {services.map((service) => (
              <ServiceCard key={service.id} service={service} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Briefcase}
            title="No services yet"
            message="Service providers will appear here once they list their offerings."
          />
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>Finance highlights</h2>
          <Link href="/finance" className={styles.seeAll}>
            See all
          </Link>
        </div>
        {financeOfferings.length > 0 ? (
          <div className={styles.cardGrid}>
            {financeOfferings.map((offering) => (
              <InstitutionalOfferingCard
                key={offering.id}
                offering={offering}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Landmark}
            title="No finance products yet"
            message="Financial institutions will appear here once they list their offerings."
          />
        )}
      </section>

      <section className={styles.howItWorksSection}>
        <div className={styles.howItWorksInner}>
          <h2 className={styles.howItWorksTitle}>
            How Agrilink connects the ecosystem
          </h2>
          <div className={styles.steps}>
            <div className={styles.step}>
              <div className={styles.stepNumber}>
                <Sprout className={styles.stepIcon} aria-hidden="true" />
              </div>
              <h3 className={styles.stepTitle}>Farmers</h3>
              <p className={styles.stepText}>
                List produce, livestock, and poultry. Reach buyers across all 47
                counties.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>
                <Users className={styles.stepIcon} aria-hidden="true" />
              </div>
              <h3 className={styles.stepTitle}>Buyers</h3>
              <p className={styles.stepText}>
                Discover agricultural products and connect directly with
                sellers.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>
                <Store className={styles.stepIcon} aria-hidden="true" />
              </div>
              <h3 className={styles.stepTitle}>Suppliers</h3>
              <p className={styles.stepText}>
                Offer equipment, inputs, and machinery that farmers need to
                grow.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>
                <Wrench className={styles.stepIcon} aria-hidden="true" />
              </div>
              <h3 className={styles.stepTitle}>Service providers</h3>
              <p className={styles.stepText}>
                Veterinary care, soil testing, consulting, and farm support
                services.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>
                <Building2 className={styles.stepIcon} aria-hidden="true" />
              </div>
              <h3 className={styles.stepTitle}>Institutions</h3>
              <p className={styles.stepText}>
                Finance, insurance, cooperatives, and agricultural support
                programmes.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.ctaSection}>
        <div className={styles.ctaInner}>
          <h2 className={styles.ctaTitle}>
            Ready to grow your
            <br />
            agricultural business?
          </h2>
          <p className={styles.ctaText}>
            Join Agrilink today. List your products, reach buyers across Kenya
            and grow your market.
          </p>
          <div className={styles.ctaActions}>
            <Link href={routes.CREATE} className={styles.ctaPrimary}>
              Start selling
              <ArrowRight className={styles.ctaIcon} aria-hidden="true" />
            </Link>
            <Link href={routes.MARKETPLACE} className={styles.ctaSecondary}>
              Browse marketplace
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
