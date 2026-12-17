import { redirect } from "next/navigation";
import { Coins } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { requirePermission } from "@/lib/permissions";
import { listAllTokenRates } from "@/services/pricing-bracket.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { TokenRateManagement } from "@/components/admin/token-rate-management";
import { AuditLogPanel } from "@/components/admin/audit-log-panel";

export const dynamic = "force-dynamic";

export default async function AdminTokenRatesPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  requirePermission(session, "admin:token:rate:manage");

  const rates = await listAllTokenRates().catch(() => []);

  return (
    <div>
      <PageHeader
        title="Token rates"
        description="Manage token rates per pricing bracket and activity. Changes apply to future listings only."
      />
      {rates.length === 0 ? (
        <EmptyState icon={Coins} title="No token rates" message="Token rates can be set from the pricing brackets page." />
      ) : (
        <TokenRateManagement rates={rates} />
      )}
      <AuditLogPanel entityTypes={["bracket_token_rate"]} />
    </div>
  );
}