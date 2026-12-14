export const routes = {
  HOME: "/",
  MARKETPLACE: "/marketplace",
  LISTINGS: "/listings",
  LISTING_DETAIL: (slug: string) => `/listings/${slug}`,
  SELLERS: "/sellers",
  SELLER_PROFILE: (id: string) => `/sellers/${id}`,
  BUYER_REQUESTS: "/buyer-requests",
  ABOUT: "/about",
  HOW_IT_WORKS: "/how-it-works",
  CONTACT: "/contact",
  SAFETY: "/safety",
  TERMS: "/terms",
  PRIVACY: "/privacy",
  PRICING: "/pricing",
  HELP: "/help",
  OFFLINE: "/offline",

  SIGN_IN: "/sign-in",
  SIGN_UP: "/sign-up",
  ONBOARDING: "/onboarding",

  SELLER_DASHBOARD: "/dashboard/seller",
  SELLER_LISTINGS: "/dashboard/seller/listings",
  SELLER_NEW_LISTING: "/dashboard/seller/listings/new",
  SELLER_SELL: "/dashboard/sell",
  SELLER_PERFORMANCE: "/dashboard/seller/performance",
  SELLER_PAYMENTS: "/dashboard/seller/payments",
  SELLER_CREDITS: "/dashboard/seller/credits",
  SELLER_NOTIFICATIONS: "/dashboard/seller/notifications",

  BUYER_DASHBOARD: "/dashboard/buyer",
  BUYER_DASHBOARD_REQUESTS: "/dashboard/buyer/requests",
  BUYER_SAVED: "/dashboard/buyer/saved",
  BUYER_CONTACTED: "/dashboard/buyer/contacted",
  BUYER_NOTIFICATIONS: "/dashboard/buyer/notifications",
  BUYER_DISCOVERY: "/dashboard/buyer/discovery",
  BUYER_SAVED_SEARCHES: "/dashboard/buyer/saved-searches",

  ADMIN: "/admin",
  ADMIN_USERS: "/admin/users",
  ADMIN_LISTINGS: "/admin/listings",
  ADMIN_MODERATION: "/admin/moderation",
  ADMIN_PAYMENTS: "/admin/payments",
  ADMIN_PRICING: "/admin/pricing",
  ADMIN_AUDIT: "/admin/audit",
  ADMIN_REPORTS: "/admin/reports",
  ADMIN_TICKETS: "/admin/tickets",
  ADMIN_CATEGORY_RELATIONSHIPS: "/admin/category-relationships",
  ADMIN_RECOMMENDATION_WEIGHTS: "/admin/recommendation-weights",
  ADMIN_GEO: "/admin/geo",
  ADMIN_AUDIT_ALIGNMENT: "/admin/audit/alignment",
  ADMIN_AUDIT_INTEGRATION: "/admin/audit/integration",

  API_SEARCH: "/api/search",
  API_FAVORITES: "/api/favorites",
  API_NOTIFICATIONS: "/api/notifications",
} as const;

export const PUBLIC_ROUTES = [
  "/",
  "/marketplace",
  "/listings",
  "/sellers",
  "/buyer-requests",
  "/about",
  "/how-it-works",
  "/contact",
  "/safety",
  "/terms",
  "/privacy",
  "/pricing",
  "/help",
  "/sign-in",
  "/sign-up",
  "/offline",
] as const;

export const PROTECTED_ROUTES = ["/dashboard", "/admin", "/onboarding"] as const;

export const ADMIN_ROUTES = ["/admin"] as const;

export const SELLER_DASHBOARD = routes.SELLER_DASHBOARD;
export const BUYER_DASHBOARD = routes.BUYER_DASHBOARD;
export const ADMIN_DASHBOARD = routes.ADMIN;

export function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.some((route) =>
    route === "/" ? pathname === "/" : pathname.startsWith(route),
  );
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTES.some((route) => pathname.startsWith(route));
}

export function isAdminRoute(pathname: string): boolean {
  return ADMIN_ROUTES.some((route) => pathname.startsWith(route));
}