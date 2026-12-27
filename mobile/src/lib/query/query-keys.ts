export const queryKeys = {
  discoveryFeed: ["discovery-feed"] as const,
  recommendations: ["recommendations"] as const,
  categories: ["categories"] as const,
  counties: ["counties"] as const,
  search: (params: Record<string, unknown>) => ["search", params] as const,
  listing: (id: string) => ["listing", id] as const,
  listings: (params: Record<string, unknown>) => ["listings", params] as const,
  profile: (username: string) => ["profile", username] as const,
  profileCredits: (username: string) => ["credits", username] as const,
  profilePayments: (username: string) => ["payments", username] as const,
  creditPackages: ["credit-packages"] as const,
  profileSaved: (username: string) => ["saved", username] as const,
  favorites: ["favorites"] as const,
  notifications: ["notifications"] as const,
  comments: (category: string, offeringId: string) =>
    ["comments", category, offeringId] as const,
  replies: (commentId: string) => ["replies", commentId] as const,
  categoryListings: (slug: string, page: number) =>
    ["category", slug, page] as const,
} as const;