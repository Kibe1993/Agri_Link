import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/admin(.*)",
  "/onboarding(.*)",
]);

export default clerkMiddleware(async (auth, request) => {
  const { response } = await updateSupabaseSession(request);
  if (isProtectedRoute(request)) {
    await auth.protect();
  }
  return response;
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|css|js)$).*)",
  ],
};