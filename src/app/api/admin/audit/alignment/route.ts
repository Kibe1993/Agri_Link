import { type NextRequest, NextResponse } from "next/server";
import { getSession } from "@/services/auth.service";
import { hasPermission, requirePermission } from "@/lib/permissions";
import { triggerAlignmentAudit, getAlignmentResults, getLatestAuditRun } from "@/services/alignment-audit.service";
import { triggerAuditSchema, auditResultQuerySchema } from "@/schemas/alignment-audit.schema";
import { success, failure } from "@/lib/errors";
import { logError, logInfo } from "@/lib/logger";
import { runUiAlignmentAudit } from "@/lib/audit/alignment-analyzer";
import type { UiBackendAlignment, AlignmentAuditRun } from "@/types/alignment-audit.types";

export async function POST(request: NextRequest) {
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

  const parsed = triggerAuditSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(failure("validation.failed", "Invalid audit trigger input"), { status: 422 });
  }

  try {
    const findings = await runUiAlignmentAudit();
    logInfo("alignment.audit.started", { count: findings.length }, correlationId);
    const auditRunId = await triggerAlignmentAudit(findings, correlationId);
    logInfo("alignment.audit.completed", { runId: auditRunId, count: findings.length }, correlationId);
    return NextResponse.json(success({ auditRunId }), { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to trigger audit";
    logError("alignment.audit.route_failed", { error: message }, correlationId);
    return NextResponse.json(failure("internal.error", message), { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json(failure("auth.unauthorized", "Authentication required"), { status: 401 });
  }
  if (!hasPermission(session, "admin:audit:read")) {
    return NextResponse.json(failure("auth.forbidden", "Admin access required"), { status: 403 });
  }

  const url = new URL(request.url);
  const runId = url.searchParams.get("run_id");

  if (runId) {
    const parsed = auditResultQuerySchema.safeParse({
      run_id: runId,
      limit: parseInt(url.searchParams.get("limit") ?? "500", 10) || 500,
    });
    if (!parsed.success) {
      return NextResponse.json(failure("validation.failed", "Invalid query parameters"), { status: 422 });
    }

    try {
      const results = await getAlignmentResults(parsed.data.run_id, undefined, parsed.data.limit);
      return NextResponse.json(success<UiBackendAlignment[]>(results), { status: 200 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to fetch results";
      return NextResponse.json(failure("internal.error", message), { status: 500 });
    }
  }

  try {
    const latest = await getLatestAuditRun();
    return NextResponse.json(success<AlignmentAuditRun | null>(latest), { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch latest run";
    return NextResponse.json(failure("internal.error", message), { status: 500 });
  }
}