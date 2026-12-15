import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type {
  AuditPersona,
  AuditPassStatus,
  WorkflowStep,
} from "@/types/integration-audit.types";

const execFileAsync = promisify(execFile);

export type AuditWorkflowResult = {
  persona: AuditPersona;
  workflowName: string;
  workflowSteps: WorkflowStep[];
  passStatus: AuditPassStatus;
  failurePoint?: string | null;
  failureReason?: string | null;
};

export class IntegrationAuditPreconditionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IntegrationAuditPreconditionError";
  }
}

type PlaywrightJsonReport = {
  stats?: {
    expected?: number;
    unexpected?: number;
    flaky?: number;
    skipped?: number;
    failures?: number;
    passes?: number;
  };
  suites?: Array<{
    title?: string;
    file?: string;
    specs?: Array<{
      title?: string;
      ok?: boolean;
      tests?: Array<{
        status?: string;
        results?: Array<{
          status?: string;
          error?: { message?: string } | null;
        }>;
      }>;
    }>;
  }>;
};

const PLAYWRIGHT_TIMEOUT_MS = 5 * 60 * 1000;

function derivePersona(specFile: string): AuditPersona {
  const base = specFile.split(/[\\/]/).pop() ?? "";
  if (base.startsWith("buyer")) return "buyer";
  if (base.startsWith("seller")) return "seller";
  if (base.startsWith("admin")) return "administrator";
  return "buyer";
}

function mapStatus(playwrightStatus: string | undefined): AuditPassStatus {
  if (playwrightStatus === "passed") return "pass";
  if (playwrightStatus === "failed") return "fail";
  return "partial";
}

export async function runIntegrationE2ESuite(): Promise<AuditWorkflowResult[]> {
  let stdout: string;
  let stderr: string;
  try {
    const result = await execFileAsync(
      "npx",
      ["playwright", "test", "--reporter=json"],
      {
        timeout: PLAYWRIGHT_TIMEOUT_MS,
        maxBuffer: 20 * 1024 * 1024,
        cwd: process.cwd(),
      },
    );
    stdout = result.stdout;
    stderr = result.stderr;
  } catch (err) {
    const e = err as NodeJS.ErrnoException & { stdout?: string; stderr?: string; code?: number | string };
    const errText = e.stderr ?? e.message ?? String(err);
    if (/playwright.*not found|not installed/i.test(errText)) {
      throw new IntegrationAuditPreconditionError(
        "Playwright is not installed. Run `npx playwright install` to install browsers.",
      );
    }
    if (/No tests found|zero specs/i.test(errText)) {
      throw new IntegrationAuditPreconditionError(
        "No E2E specs were found. Ensure tests/e2e/*.spec.ts exists and preconditions (dev server + Clerk test users) are met.",
      );
    }
    stdout = e.stdout ?? "";
    stderr = errText;
  }

  let report: PlaywrightJsonReport;
  try {
    report = JSON.parse(stdout) as PlaywrightJsonReport;
  } catch {
    throw new IntegrationAuditPreconditionError(
      `Failed to parse Playwright JSON report. stderr: ${stderr.slice(0, 500)}`,
    );
  }

  const totalSpecs = report.stats?.expected ?? 0;
  if (totalSpecs === 0 && (report.stats?.skipped ?? 0) === 0) {
    throw new IntegrationAuditPreconditionError(
      "Playwright ran zero specs. Ensure the dev server is running and Clerk test users are configured.",
    );
  }

  const results: AuditWorkflowResult[] = [];
  for (const suite of report.suites ?? []) {
    const specFile = suite.file ?? suite.title ?? "unknown";
    const persona = derivePersona(specFile);
    for (const spec of suite.specs ?? []) {
      const test = spec.tests?.[0];
      const status = test?.results?.[0]?.status ?? test?.status ?? "skipped";
      const errorMessage = test?.results?.[0]?.error?.message ?? null;
      results.push({
        persona,
        workflowName: spec.title ?? specFile,
        workflowSteps: [],
        passStatus: mapStatus(status),
        failurePoint: status === "failed" ? specFile : null,
        failureReason: errorMessage,
      });
    }
  }

  return results;
}