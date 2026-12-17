import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/admin(.*)",
  "/onboarding(.*)",
  "/create(.*)",
  "/profile(.*)",
]);

const isLegacyDashboardRoute = createRouteMatcher([
  "/dashboard/seller(.*)",
  "/dashboard/buyer(.*)",
  "/dashboard/professional(.*)",
  "/dashboard/institution(.*)",
  "/dashboard/supplier(.*)",
  "/dashboard/sell(.*)",
]);

export default clerkMiddleware(async (auth, request) => {
  const correlationId = crypto.randomUUID();

  if (isLegacyDashboardRoute(request)) {
    const url = new URL(request.url);
    return NextResponse.redirect(new URL("/profile", url.origin), { status: 307 });
  }

  const templateName = process.env.CLERK_JWT_TEMPLATE_NAME ?? "supabase";
  const authResult = await auth();
  let token: string | null = null;
  if ("getToken" in authResult) {
    try {
      token = await (
        authResult as {
          getToken: (opts?: { template?: string }) => Promise<string | null>;
        }
      ).getToken({ template: templateName });
    } catch {
      token = null;
    }
  }
  const { response } = await updateSupabaseSession(request, token);

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-correlation-id", correlationId);

  const modifiedResponse = NextResponse.next({
    request: { headers: requestHeaders },
  });

  for (const { name, value, ...options } of response.cookies.getAll()) {
    modifiedResponse.cookies.set(name, value, options);
  }

  modifiedResponse.headers.set("x-correlation-id", correlationId);

  if (isProtectedRoute(request)) {
    await auth.protect();
  }

  return modifiedResponse;
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/.*|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|css|js)$).*)",
  ],
};