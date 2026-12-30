import Link from "next/link";
import { ListingCardDispatcher, type DispatchableListing } from "@/components/cards/listing-card-dispatcher";
import { RecommendationCardWrapper } from "./recommendation-card-wrapper";
import type { RecommendationItem } from "@/types/recommendation.types";
import type { ListingSummary } from "@/types/search.types";
import styles from "./recommendation-section.module.css";

type Props = {
  recommendations: RecommendationItem[];
  title?: string;
  seeAllHref?: string;
  emptyMessage?: string;
};

function candidateToListingSummary(item: RecommendationItem): ListingSummary {
  const c = item.listing;
  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    price: c.price,
    price_unit: c.price_unit,
    price_type: "fixed",
    custom_category: null,
    display_category_name: c.category_name ?? "",
    category_id: c.category_id ?? null,
    category_name: c.category_name ?? null,
    category_slug: c.category_slug ?? null,
    county_name: c.geo_entity_name,
    locality: null,
    seller_type: c.seller_type,
    seller_profile_id: c.seller_profile_id,
    is_featured: c.is_featured,
    primary_image_url: c.primary_image_url,
    condition: c.condition,
    created_at: c.created_at,
    description: null,
    seller_name: null,
    seller_avatar_url: null,
    comment_count: 0,
    favorite_count: 0,
    dislike_count: 0,
    relevance_score: item.relevanceScore,
  };
}

export function RecommendationSection({
  recommendations,
  title = "Recommended for you",
  seeAllHref,
  emptyMessage,
}: Props) {
  if (recommendations.length === 0) {
    if (!emptyMessage) return null;
    return (
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <h2 className={styles.sectionTitle}>{title}</h2>
        </div>
        <p className={styles.empty}>{emptyMessage}</p>
      </section>
    );
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>{title}</h2>
        {seeAllHref && (
          <Link href={seeAllHref} className={styles.seeAll}>
            See all
          </Link>
        )}
      </div>
      <div className={styles.grid}>
        {recommendations.map((item) => {
          const summary = candidateToListingSummary(item);
          return (
            <div key={item.listing.id} className={styles.cardWrap}>
              <RecommendationCardWrapper
                listingId={item.listing.id}
                relevanceScore={item.relevanceScore}
              >
                <ListingCardDispatcher
                  listing={{ ...summary, card_type: "produce" } as DispatchableListing}
                />
              </RecommendationCardWrapper>
              {item.explanation && (
                <p className={styles.explanation}>{item.explanation}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}