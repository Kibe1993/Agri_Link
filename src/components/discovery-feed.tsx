"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import Image from "next/image";

import type { DiscoveryFeedItem, DiscoveryFeedResult } from "@/types/discovery-feed.types";
import styles from "./discovery-feed.module.css";

type DiscoveryFeedProps = {
  initialItems?: DiscoveryFeedItem[];
  initialHasHistory?: boolean;
};

export function DiscoveryFeed({ initialItems, initialHasHistory }: DiscoveryFeedProps) {
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, isLoading, isError, refetch } =
    useInfiniteQuery<DiscoveryFeedResult>({
      queryKey: ["discovery-feed"],
      queryFn: async ({ pageParam }) => {
        const page = typeof pageParam === "number" ? pageParam : 1;
        const res = await fetch(`/api/discovery-feed?page=${page}&page_size=20`);
        if (!res.ok) throw new Error("Failed to load feed");
        const json = await res.json();
        return json.data as DiscoveryFeedResult;
      },
      initialPageParam: 1,
      getNextPageParam: (lastPage) =>
        lastPage.has_more ? lastPage.page + 1 : undefined,
      initialData:
        initialItems && initialItems.length > 0
          ? {
              pages: [
                {
                  items: initialItems,
                  has_history: initialHasHistory ?? false,
                  page: 1,
                  page_size: 20,
                  has_more: initialItems.length === 20,
                },
              ],
              pageParams: [1],
            }
          : undefined,
    });

  if (isLoading) {
    return (
      <div className={styles.feed}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={styles.skeleton} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className={styles.error}>
        <p>Failed to load your feed.</p>
        <button type="button" className={styles.retry} onClick={() => refetch()}>
          Retry
        </button>
      </div>
    );
  }

  const allItems = data?.pages.flatMap((p) => p.items) ?? [];
  const hasHistory = data?.pages[0]?.has_history ?? false;

  if (allItems.length === 0) {
    return (
      <div className={styles.empty}>
        {hasHistory ? (
          <p>No personalized recommendations right now. Try saving a search or updating your location.</p>
        ) : (
          <p>Here are some recent listings across the marketplace. Save searches or update your location for personalized recommendations.</p>
        )}
      </div>
    );
  }

  return (
    <div className={styles.feed}>
      {allItems.map((item) => (
        <article key={`${item.listing_id}-${item.source}`} className={styles.item}>
          {item.primary_image_url && (
            <Image
              src={item.primary_image_url}
              alt={item.title}
              width={80}
              height={80}
              className={styles.image}
              loading="lazy"
            />
          )}
          <div className={styles.content}>
            <h3 className={styles.title}>{item.title}</h3>
            <p className={styles.price}>
              KSh {Number(item.price).toLocaleString()}
              {item.price_unit ? ` / ${item.price_unit}` : ""}
            </p>
            <p className={styles.reason}>{item.explanation}</p>
            <a href={`/listings/${item.slug}`} className={styles.link}>
              View listing
            </a>
          </div>
        </article>
      ))}
      {hasNextPage && (
        <button
          type="button"
          className={styles.loadMore}
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        >
          {isFetchingNextPage ? "Loading..." : "Load more"}
        </button>
      )}
    </div>
  );
}
