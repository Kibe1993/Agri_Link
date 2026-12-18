import { Sprout, ShoppingCart, Briefcase, Landmark, Compass } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { getSupabasePublic } from "@/lib/supabase/public";
import { getCategoryTree } from "@/services/category.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { routes } from "@/lib/routes";
import type { CategoryTreeNode } from "@/types/category.types";
import styles from "./page.module.css";

type MarketArea = {
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
  count: number;
};

export default async function ExplorePage() {
  const supabase = await getSupabasePublic();

  const [produceCountResult, productsCountResult, serviceCountResult, financeCountResult, categoryTree] = await Promise.allSettled([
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
    getCategoryTree(),
  ]);

  const produceCount = produceCountResult.status === "fulfilled"
    ? ((produceCountResult.value.data as { total?: number } | null)?.total ?? 0)
    : 0;
  const productsCount = productsCountResult.status === "fulfilled"
    ? ((productsCountResult.value.data as { total?: number } | null)?.total ?? 0)
    : 0;
  const serviceCount = serviceCountResult.status === "fulfilled" ? (serviceCountResult.value.count ?? 0) : 0;
  const financeCount = financeCountResult.status === "fulfilled" ? (financeCountResult.value.count ?? 0) : 0;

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

  const topLevelCategories = (categoryTree.status === "fulfilled" ? (categoryTree.value as CategoryTreeNode[]) : [])
    .filter((c) => c.parent_id === null)
    .slice(0, 8);

  const totalListings = produceCount + productsCount + serviceCount + financeCount;

  return (
    <div className={styles.page}>
      <PageHeader
        title="Explore"
        description="Browse all agricultural marketplace areas — produce, products, services, and finance."
      />

      {totalListings === 0 ? (
        <EmptyState
          icon={Compass}
          title="No listings available yet"
          message="Be the first to list your agricultural products, services, or financial offerings on Agrilink."
          action={
            <Button as="link" href={routes.SELLER_SELL} variant="primary" size="md">
              Start selling
            </Button>
          }
        />
      ) : (
        <section className={styles.areasGrid} aria-label="Marketplace areas">
          {areas.map((area) => {
            const Icon = area.icon;
            return (
              <article key={area.name} className={styles.areaCard}>
                <div className={styles.areaIconWrap}>
                  <Icon className={styles.areaIcon} aria-hidden="true" />
                </div>
                <h2 className={styles.areaName}>{area.name}</h2>
                <p className={styles.areaDescription}>{area.description}</p>
                <p className={styles.areaCount}>
                  {area.count} {area.count === 1 ? "listing" : "listings"}
                </p>
                <Button as="link" href={area.href} variant="primary" size="sm">
                  Explore
                </Button>
              </article>
            );
          })}
        </section>
      )}

      {topLevelCategories.length > 0 && (
        <section className={styles.categoriesSection} aria-label="Popular categories">
          <h2 className={styles.categoriesTitle}>Popular categories</h2>
          <div className={styles.categoriesGrid}>
            {topLevelCategories.map((cat) => (
              <Button
                key={cat.id}
                as="link"
                href={`${routes.MARKETPLACE}?category=${cat.id}`}
                variant="secondary"
                size="sm"
              >
                {cat.name}
              </Button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}