export const PUBLIC_ROUTES = [
  "/",
  "/marketplace",
  "/listing",
  "/seller",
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
] as const;

export const PROTECTED_ROUTES = ["/dashboard", "/admin", "/onboarding"] as const;

export const ADMIN_ROUTES = ["/admin"] as const;

export const SELLER_DASHBOARD = "/dashboard/seller" as const;
export const BUYER_DASHBOARD = "/dashboard/buyer" as const;
export const ADMIN_DASHBOARD = "/admin" as const;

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