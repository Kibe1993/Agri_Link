import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Sprout, ShoppingCart, Briefcase, Landmark, ShieldCheck, MapPin, PackageSearch } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getCategoryTree } from "@/services/category.service";
import { getCategoryImage } from "@/lib/category-images";
import { getRecentListings } from "@/services/search.service";
import { getCounties } from "@/services/profile.service";
import { getSupabasePublic } from "@/lib/supabase/public";
import { ListingCard } from "@/components/listing-card";
import { ServiceCard, type ServiceCardData } from "@/components/service-card";
import {
  InstitutionalOfferingCard,
  type InstitutionalOfferingCardData,
} from "@/components/institutional-offering-card";
import { HeroSearch } from "@/components/hero-search";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { routes } from "@/lib/routes";
import type { CategoryTreeNode } from "@/types/category.types";
import type { ListingSummary } from "@/types/search.types";
import type { County } from "@/types/auth.types";
import styles from "./page.module.css";

const GRADIENT_CLASSES = [
  styles.gradient1,
  styles.gradient2,
  styles.gradient3,
  styles.gradient4,
  styles.gradient5,
  styles.gradient6,
];

type MarketArea = {
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
  count: number;
};

export default async function HomePage() {
  const supabase = await getSupabasePublic();

  const [
    categoryTreeResult,
    recentListingsResult,
    countiesResult,
    produceCountResult,
    productsCountResult,
    serviceCountResult,
    financeCountResult,
    servicesResult,
    financeResult,
  ] = await Promise.allSettled([
    getCategoryTree(),
    getRecentListings(8),
    getCounties(),
    supabase.rpc("search_listings", { p_listing_type: "produce", p_page_size: 1 }),
    supabase.rpc("search_listings", { p_listing_type: "products", p_page_size: 1 }),
    supabase

      .from("service_offering")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("institutional_offering")
      .select("id", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("service_offering")
      .select(`
        id,
        title,
        slug,
        description,
        pricing_model,
        price,
        category:category_id ( id, name, slug ),
        provider:provider_profile_id ( id, full_name, profile_image_url ),
        service_offering_image!left ( image_url, is_primary, display_order )
      `)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(4),
    supabase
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
      .eq("status", "active")
      .eq("moderation_status", "approved")
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const categoryTree = categoryTreeResult.status === "fulfilled" ? (categoryTreeResult.value as CategoryTreeNode[]) : [];
  const recentListings = recentListingsResult.status === "fulfilled" ? recentListingsResult.value : [];
  const counties = countiesResult.status === "fulfilled" ? countiesResult.value : [];

  const mainCategories = (categoryTree as CategoryTreeNode[]).filter(
    (c) => c.parent_id === null,
  );
  const featuredListings = recentListings
    .filter((l: ListingSummary) => l.is_featured)
    .slice(0, 4);
  const otherListings = recentListings
    .filter((l: ListingSummary) => !l.is_featured)
    .slice(0, 4);

  const produceCount = produceCountResult.status === "fulfilled"
    ? (produceCountResult.value.data as { total?: number } | null)?.total ?? 0
    : 0;
  const productsCount = productsCountResult.status === "fulfilled"
    ? (productsCountResult.value.data as { total?: number } | null)?.total ?? 0
    : 0;
  const serviceCount = serviceCountResult.status === "fulfilled" ? serviceCountResult.value.count ?? 0 : 0;
  const financeCount = financeCountResult.status === "fulfilled" ? financeCountResult.value.count ?? 0 : 0;

  const services = servicesResult.status === "fulfilled"
    ? (servicesResult.value.data ?? []) as ServiceCardData[]
    : [];
  const financeOfferings = financeResult.status === "fulfilled"
    ? (financeResult.value.data ?? []) as InstitutionalOfferingCardData[]
    : [];

  const areas: MarketArea[] = [
    {
      name: "Produce",
      description: "Fresh agricultural produce — crops, livestock, poultry, and eggs from Kenyan farmers.",
      href: routes.PRODUCE,
      icon: Sprout,
      count: produceCount,
    },
    {
      name: "Products",
      description: "Farm equipment, inputs, tools, and machinery for your agricultural operations.",
      href: routes.PRODUCTS,
      icon: ShoppingCart,
      count: productsCount,
    },
    {
      name: "Services",
      description: "Professional agricultural services — consulting, veterinary, training, and more.",
      href: "/services",
      icon: Briefcase,
      count: serviceCount,
    },
    {
      name: "Finance",
      description: "Loans, savings, insurance, and grant programmes from verified institutions.",
      href: "/finance",
      icon: Landmark,
      count: financeCount,
    },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={styles.heroEyebrow}>Agricultural marketplace for Kenya</span>
          <h1 className={styles.heroTitle}>
            Where Agriculture<br />
            Meets Opportunity.
          </h1>
          <p className={styles.heroSubtitle}>
            Discover agricultural products, connect with trusted sellers and find buyers across all 47 counties of Kenya.
          </p>
          <HeroSearch counties={counties as County[]} />
          <div className={styles.heroActions}>
            <Button as="link" href={routes.MARKETPLACE} variant="secondary" size="md">
              Browse marketplace
              <ArrowRight className={styles.inlineIcon} aria-hidden="true" />
            </Button>
            <Button as="link" href={routes.SELLER_SELL} variant="primary" size="md">
              Post a listing
            </Button>
          </div>
        </div>
        <div className={styles.heroImage}>
          <Image
            src="/hero.png"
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
            <span className={styles.trustText}>Verified sellers across Kenya</span>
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
              <Link key={area.name} href={area.href} className={styles.areaCard}>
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
          {mainCategories.slice(0, 6).map((cat, idx) => {
            const gradientClass = GRADIENT_CLASSES[idx % GRADIENT_CLASSES.length] ?? "";
            const isLarge = idx === 0 || idx === 3;
            const categoryImageSrc = getCategoryImage(cat.slug);
            return (
              <Link
                key={cat.id}
                href={`/marketplace?category=${cat.id}`}
                className={`${styles.categoryTile} ${gradientClass} ${isLarge ? styles.categoryTileLarge : ""}`}
              >
                {categoryImageSrc && (
                  <Image
                    src={categoryImageSrc}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 50vw, 33vw"
                    className={styles.categoryImage}
                    loading="lazy"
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
              <ListingCard key={listing.id} listing={listing} />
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
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}

      {recentListings.length === 0 && (
        <section className={styles.section}>
          <EmptyState
            icon={PackageSearch}
            title="No listings yet"
            message="Be the first to list your agricultural products on Agrilink."
            action={
              <Button as="link" href={routes.SELLER_SELL} variant="primary" size="md">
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
              <InstitutionalOfferingCard key={offering.id} offering={offering} />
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
          <h2 className={styles.howItWorksTitle}>How Agrilink works</h2>
          <div className={styles.steps}>
            <div className={styles.step}>
              <div className={styles.stepNumber}>01</div>
              <h3 className={styles.stepTitle}>List your product</h3>
              <p className={styles.stepText}>
                Create a listing in minutes with photos, pricing and location details.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>02</div>
              <h3 className={styles.stepTitle}>Buyers find you</h3>
              <p className={styles.stepText}>
                Buyers across Kenya browse and search for exactly what they need.
              </p>
            </div>
            <div className={styles.step}>
              <div className={styles.stepNumber}>03</div>
              <h3 className={styles.stepTitle}>Connect directly</h3>
              <p className={styles.stepText}>
                Reveal contact details, call or WhatsApp to negotiate and close the deal.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.ctaSection}>
        <div className={styles.ctaInner}>
          <h2 className={styles.ctaTitle}>
            Ready to grow your<br />agricultural business?
          </h2>
          <p className={styles.ctaText}>
            Join Agrilink today. List your products, reach buyers across Kenya and grow your market.
          </p>
          <div className={styles.ctaActions}>
            <Link href={routes.SELLER_SELL} className={styles.ctaPrimary}>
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
