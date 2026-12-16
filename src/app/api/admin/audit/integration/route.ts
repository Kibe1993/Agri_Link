import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { hasPermission, requirePermission } from "@/lib/permissions";
import {
  triggerIntegrationAudit,
  getAuditResults,
  getLatestAuditRun,
  getAuditSummary,
} from "@/services/integration-audit.service";
import { triggerIntegrationAuditSchema, auditResultQuerySchema } from "@/schemas/integration-audit.schema";
import { success, failure } from "@/lib/errors";
import { logError, logInfo } from "@/lib/logger";
import {
  runIntegrationE2ESuite,
  IntegrationAuditPreconditionError,
} from "@/lib/audit/integration-e2e-runner";
import type { IntegrationAuditResult, IntegrationAuditRun, IntegrationAuditSummary } from "@/types/integration-audit.types";
import { isProduction } from "@/lib/env";

export async function POST(request: NextRequest) {
  if (!isProduction) {
    return NextResponse.json(failure("audit.disabled", "Integration audit is disabled in this environment"), { status: 404 });
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  }
  try {
    requirePermission(session, "admin:audit:trigger");
  } catch {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const correlationId = request.headers.get("X-Correlation-Id") ?? undefined;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = triggerIntegrationAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid audit trigger input"), { status: 422 });
  }

  try {
    const results = await runIntegrationE2ESuite();
    logInfo("integration.audit.started", { count: results.length }, correlationId);
    const auditRunId = await triggerIntegrationAudit(results, correlationId);
    logInfo("integration.audit.completed", { runId: auditRunId, count: results.length }, correlationId);
    return NextResponse.json(success({ auditRunId }), { status: 200 });
  } catch (error) {
    if (error instanceof IntegrationAuditPreconditionError) {
      logError("integration.audit.preconditions_unmet", { error: error.message }, correlationId);
      return NextResponse.json(failure("audit.preconditions_unmet", error.message), { status: 500 });
    }
    const message = error instanceof Error ? error.message : "Failed to trigger audit";
    logError("integration.audit.route_failed", { error: message }, correlationId);
    return NextResponse.json(failure("internal.error", message), { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  if (!isProduction) {
    return NextResponse.json(failure("audit.disabled", "Integration audit is disabled in this environment"), { status: 404 });
  }
  const session = await getSession();
  if (!session) {
    return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  }
  if (!hasPermission(session, "admin:audit:read")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const url = new URL(request.url);
  const runId = url.searchParams.get("run_id");
  const summary = url.searchParams.get("summary");

  if (summary === "true") {
    try {
      const auditSummary = await getAuditSummary();
      return NextResponse.json(success<IntegrationAuditSummary>(auditSummary), { status: 200 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to fetch summary";
      return NextResponse.json(failure("internal.error", message), { status: 500 });
    }
  }

  if (runId) {
    const parsed = auditResultQuerySchema.safeParse({
      run_id: runId,
      limit: parseInt(url.searchParams.get("limit") ?? "500", 10) || 500,
    });
    if (!parsed.success) {
      return NextResponse.json(failure("validation.failed", "Invalid query parameters"), { status: 422 });
    }

    try {
      const results = await getAuditResults(parsed.data.run_id, undefined, undefined, parsed.data.limit);
      return NextResponse.json(success<IntegrationAuditResult[]>(results), { status: 200 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to fetch results";
      return NextResponse.json(failure("internal.error", message), { status: 500 });
    }
  }

  try {
    const latest = await getLatestAuditRun();
    return NextResponse.json(success<IntegrationAuditRun | null>(latest), { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch latest run";
    return NextResponse.json(failure("internal.error", message), { status: 500 });
  }
}