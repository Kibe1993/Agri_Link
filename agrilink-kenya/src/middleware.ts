import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server";
import { hasValidClerkPublishableKey } from "@/lib/clerk-config";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

function isProtectedRoute(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  return ["/dashboard", "/admin", "/onboarding"].some(
    (root) => pathname === root || pathname.startsWith(`${root}/`),
  );
}

export default async function middleware(request: NextRequest, event: NextFetchEvent) {
  if (hasValidClerkPublishableKey) {
    const { clerkMiddleware } = await import("@clerk/nextjs/server");
    const clerkHandler = clerkMiddleware(async (auth, clerkRequest) => {
      const { response } = await updateSupabaseSession(clerkRequest);
      if (isProtectedRoute(clerkRequest)) {
        await auth.protect();
      }
      return response;
    });
    return clerkHandler(request, event);
  }

  if (isProtectedRoute(request)) {
    return new NextResponse("Authentication is unavailable because Clerk is not configured.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const { response } = await updateSupabaseSession(request);
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|css|js)$).*)",
  ],
};
