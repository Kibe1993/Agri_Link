import { runUiAlignmentAudit } from "../src/lib/audit/alignment-analyzer";

async function main(): Promise<void> {
  const findings = await runUiAlignmentAudit();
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

main().catch((err) => {
  process.stderr.write(`Audit failed: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});