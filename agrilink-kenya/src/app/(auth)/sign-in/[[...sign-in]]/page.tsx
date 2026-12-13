import { ClerkSignIn } from "@/components/clerk-auth";
import { routes } from "@/lib/routes";
import styles from "./page.module.css";

const ALLOWED_REDIRECT_PREFIXES = [
  "/dashboard",
  "/admin",
  "/onboarding",
  "/listings",
  "/sellers",
  "/buyer-requests",
  "/marketplace",
];

function validateRedirectUrl(raw: string | undefined): string {
  const defaultRedirect = routes.SELLER_DASHBOARD;
  if (!raw) return defaultRedirect;

  try {
    const decoded = decodeURIComponent(raw);

    if (!decoded.startsWith("/")) return defaultRedirect;
    if (decoded.includes("//")) return defaultRedirect;
    if (decoded.includes("://")) return defaultRedirect;

    if (
      !ALLOWED_REDIRECT_PREFIXES.some((prefix) => decoded.startsWith(prefix))
    ) {
      return defaultRedirect;
    }

    return decoded;
  } catch {
    return defaultRedirect;
  }
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[]>>;
}) {
  const params = await searchParams;
  const rawRedirect =
    typeof params.redirect_url === "string"
      ? params.redirect_url
      : Array.isArray(params.redirect_url)
        ? params.redirect_url[0]
        : undefined;
  const redirectUrl = validateRedirectUrl(rawRedirect);

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Sign in to Agrilink</h1>
      <ClerkSignIn fallbackRedirectUrl={redirectUrl} />
    </div>
  );
}