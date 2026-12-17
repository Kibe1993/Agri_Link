import { redirect } from "next/navigation";
import { Tags } from "lucide-react";
import { getSession } from "@/services/auth.service";
import { requirePermission } from "@/lib/permissions";
import { listBrackets } from "@/services/pricing-bracket.service";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { PricingBracketManagement } from "@/components/admin/pricing-bracket-management";
import { AuditLogPanel } from "@/components/admin/audit-log-panel";

export const dynamic = "force-dynamic";

export default async function AdminPricingBracketsPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  requirePermission(session, "admin:pricing:bracket:manage");

  const brackets = await listBrackets().catch(() => []);

  return (
    <div>
      <PageHeader
        title="Pricing brackets"
        description="Manage commercial pricing brackets and their token rates. Changes apply to future listings only."
      />
      {brackets.length === 0 ? (
        <EmptyState icon={Tags} title="No pricing brackets" message="Create your first pricing bracket to get started." />
      ) : (
        <PricingBracketManagement brackets={brackets} />
      )}
      <AuditLogPanel entityTypes={["commercial_pricing_bracket", "bracket_token_rate"]} />
    </div>
  );
}