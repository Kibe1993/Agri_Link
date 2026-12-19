import { redirect } from "next/navigation";
import { Package } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { requirePermission } from "@/lib/permissions";
import { getAllCreditPackagesForAdmin } from "@/services/credit-package.service";
import { listBrackets } from "@/services/pricing-bracket.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import styles from "./page.module.css";

export const dynamic = "force-dynamic";

export default async function AdminCreditPackagesPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  requirePermission(session, "admin:credits:manage");

  const [packages, brackets] = await Promise.all([
    getAllCreditPackagesForAdmin().catch(() => []),
    listBrackets().catch(() => []),
  ]);

  const bracketMap = new Map(brackets.map((b) => [b.id, b.display_name]));

  return (
    <div className={styles.page}>
      <PageHeader
        title="Credit packages"
        description="Manage account-specific credit packages. Different bundles per commercial bracket. One unified credit currency."
      />
      {packages.length === 0 ? (
        <EmptyState icon={Package} title="No credit packages" message="Create your first credit package to get started." />
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={styles.th}>Bracket</th>
                <th className={styles.th}>Package</th>
                <th className={styles.th}>Credits</th>
                <th className={styles.th}>Price (KES)</th>
                <th className={styles.th}>Per credit</th>
                <th className={styles.th}>Active</th>
                <th className={styles.th}>Order</th>
              </tr>
            </thead>
            <tbody>
              {packages.map((pkg) => (
                <tr key={pkg.id} className={styles.row}>
                  <td className={styles.td}>{bracketMap.get(pkg.bracket_id) ?? pkg.bracket_id}</td>
                  <td className={styles.td}>{pkg.display_name}</td>
                  <td className={styles.td}>{pkg.credits}</td>
                  <td className={styles.td}>{pkg.price.toLocaleString()}</td>
                  <td className={styles.td}>{(pkg.price / pkg.credits).toFixed(2)}</td>
                  <td className={styles.td}>
                    <span className={pkg.is_active ? styles.activeBadge : styles.inactiveBadge}>
                      {pkg.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className={styles.td}>{pkg.sort_order}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}