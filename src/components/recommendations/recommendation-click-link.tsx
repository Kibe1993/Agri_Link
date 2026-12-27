"use client";

import Link from "next/link";
import { useBehaviouralTracking } from "@/lib/behavioural-tracker";

type Props = {
  href: string;
  listingId: string;
  relevanceScore?: number;
  children: React.ReactNode;
};

/**
 * Client-side link that tracks a `recommendation_click` behavioural event
 * when the user clicks through to a recommended listing.
 *
 * Render this inside server components (e.g. RecommendationSection) to
 * wire client-side behavioural tracking without converting the parent
 * to a client component.
 */
export function RecommendationClickLink({ href, listingId, relevanceScore, children }: Props) {
  const { trackRecommendationClick } = useBehaviouralTracking();
  return (
    <Link
      href={href}
      onClick={() => trackRecommendationClick(listingId, relevanceScore)}
    >
      {children}
    </Link>
  );
}