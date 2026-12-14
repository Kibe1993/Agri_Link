import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";

type Finding = {
  controlIdentifier: string;
  controlType: string;
  alignmentStatus: string;
  backendOperation: string | null;
  evidence: string;
  remediationAction: string | null;
};

const ROOT = join(process.cwd(), "src");
const COMPONENTS_DIR = join(ROOT, "components");
const APP_DIR = join(ROOT, "app");
const API_DIR = join(APP_DIR, "api");

const API_CALL_PATTERNS = [
  /\bapiClient\b/,
  /\bfetch\s*\(/,
  /\baxios\b/,
  /useMutation/,
  /useQuery/,
  /server action/,
];

const BUTTON_PATTERN = /<button[^>]*onClick\s*=\s*\{([^}]+)\}/gi;
const FORM_PATTERN = /<form[^>]*onSubmit\s*=\s*\{([^}]+)\}/gi;
const LINK_PATTERN = /<Link[^>]*href\s*=\s*["{]([^">}]+)/gi;
const FILTER_PATTERN = /data-testid\s*=\s*["']filter[^"']*["']/gi;
const SORT_PATTERN = /data-testid\s*=\s*["']sort[^"']*["']/gi;
const PAGINATION_PATTERN = /data-testid\s*=\s*["']pagination[^"']*["']/gi;

function walkDir(dir: string, exts: string[]): string[] {
  const results: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return results;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    let stat;
    try {
      stat = statSync(full);
    } catch {
      continue;
    }
    if (stat.isDirectory()) {
      results.push(...walkDir(full, exts));
    } else if (exts.includes(extname(full))) {
      results.push(full);
    }
  }
  return results;
}

function hasApiCall(content: string): boolean {
  return API_CALL_PATTERNS.some((p) => p.test(content));
}

function extractHandlerName(match: string): string {
  const cleaned = match.trim().replace(/^\s*/, "");
  if (cleaned.includes("=>") || cleaned.includes("async")) return cleaned.slice(0, 60);
  return cleaned.slice(0, 60);
}

function auditFile(filePath: string, content: string): Finding[] {
  const findings: Finding[] = [];
  const rel = relative(process.cwd(), filePath).replace(/\\/g, "/");
  const lines = content.split("\n");

  let match: RegExpExecArray | null;

  BUTTON_PATTERN.lastIndex = 0;
  while ((match = BUTTON_PATTERN.exec(content)) !== null) {
    const lineNum = content.slice(0, match.index).split("\n").length;
    const handler = match[1] ?? "";
    const hasApi = hasApiCall(handler) || hasApiCall(lines.slice(lineNum - 1, lineNum + 10).join("\n"));
    findings.push({
      controlIdentifier: `${rel}:${lineNum}:button`,
      controlType: "button",
      alignmentStatus: hasApi ? "fully_functional" : "visually_present_non_functional",
      backendOperation: hasApi ? extractHandlerName(handler) : null,
      evidence: `${rel}:${lineNum}`,
      remediationAction: hasApi ? null : "Connect onClick handler to API call or server action",
    });
  }

  FORM_PATTERN.lastIndex = 0;
  while ((match = FORM_PATTERN.exec(content)) !== null) {
    const lineNum = content.slice(0, match.index).split("\n").length;
    const handler = match[1] ?? "";
    const hasApi = hasApiCall(handler) || hasApiCall(lines.slice(lineNum - 1, lineNum + 20).join("\n"));
    findings.push({
      controlIdentifier: `${rel}:${lineNum}:form`,
      controlType: "form",
      alignmentStatus: hasApi ? "fully_functional" : "visually_present_non_functional",
      backendOperation: hasApi ? extractHandlerName(handler) : null,
      evidence: `${rel}:${lineNum}`,
      remediationAction: hasApi ? null : "Connect form onSubmit to API submission",
    });
  }

  LINK_PATTERN.lastIndex = 0;
  while ((match = LINK_PATTERN.exec(content)) !== null) {
    const lineNum = content.slice(0, match.index).split("\n").length;
    const href = match[1] ?? "";
    findings.push({
      controlIdentifier: `${rel}:${lineNum}:link->${href}`,
      controlType: "link",
      alignmentStatus: "fully_functional",
      backendOperation: `navigate:${href}`,
      evidence: `${rel}:${lineNum}`,
      remediationAction: null,
    });
  }

  if (FILTER_PATTERN.test(content)) {
    const lineNum = content.search(FILTER_PATTERN) >= 0
      ? content.slice(0, content.search(FILTER_PATTERN)).split("\n").length
      : 1;
    const hasApi = hasApiCall(content);
    findings.push({
      controlIdentifier: `${rel}:${lineNum}:filter`,
      controlType: "filter",
      alignmentStatus: hasApi ? "fully_functional" : "visually_present_non_functional",
      backendOperation: hasApi ? "search/filter query" : null,
      evidence: `${rel}:${lineNum}`,
      remediationAction: hasApi ? null : "Connect filter to backend search query",
    });
  }

  if (SORT_PATTERN.test(content)) {
    const hasApi = hasApiCall(content);
    findings.push({
      controlIdentifier: `${rel}:sort`,
      controlType: "sort_control",
      alignmentStatus: hasApi ? "fully_functional" : "visually_present_non_functional",
      backendOperation: hasApi ? "sort parameter" : null,
      evidence: rel,
      remediationAction: hasApi ? null : "Connect sort to backend query parameter",
    });
  }

  if (PAGINATION_PATTERN.test(content)) {
    const hasApi = hasApiCall(content);
    findings.push({
      controlIdentifier: `${rel}:pagination`,
      controlType: "pagination",
      alignmentStatus: hasApi ? "fully_functional" : "visually_present_non_functional",
      backendOperation: hasApi ? "page/page_size parameter" : null,
      evidence: rel,
      remediationAction: hasApi ? null : "Connect pagination to backend query",
    });
  }

  return findings;
}

function auditApiRoutes(): Finding[] {
  const findings: Finding[] = [];
  const routeFiles = walkDir(API_DIR, [".ts"]);
  for (const file of routeFiles) {
    const rel = relative(process.cwd(), file).replace(/\\/g, "/");
    const content = readFileSync(file, "utf-8");
    const hasGet = /\bexport\s+(async\s+)?function\s+GET\b/.test(content);
    const hasPost = /\bexport\s+(async\s+)?function\s+POST\b/.test(content);
    const methods = [hasGet && "GET", hasPost && "POST"].filter(Boolean).join(",");
    findings.push({
      controlIdentifier: rel,
      controlType: "admin_action",
      alignmentStatus: "functional_no_ui",
      backendOperation: methods,
      evidence: rel,
      remediationAction: "Verify frontend calls this route",
    });
  }
  return findings;
}

function main(): void {
  const findings: Finding[] = [];

  const componentFiles = walkDir(COMPONENTS_DIR, [".tsx"]);
  for (const file of componentFiles) {
    const content = readFileSync(file, "utf-8");
    findings.push(...auditFile(file, content));
  }

  const pageFiles = walkDir(APP_DIR, [".tsx"]).filter((f) => f.endsWith("page.tsx"));
  for (const file of pageFiles) {
    const content = readFileSync(file, "utf-8");
    findings.push(...auditFile(file, content));
  }

  findings.push(...auditApiRoutes());

  const summary = {
    total: findings.length,
    fully_functional: findings.filter((f) => f.alignmentStatus === "fully_functional").length,
    visually_present_non_functional: findings.filter((f) => f.alignmentStatus === "visually_present_non_functional").length,
    functional_no_ui: findings.filter((f) => f.alignmentStatus === "functional_no_ui").length,
    decorative: findings.filter((f) => f.alignmentStatus === "decorative").length,
  };

  const output = { summary, findings };
  process.stdout.write(JSON.stringify(output, null, 2) + "\n");
}

main();