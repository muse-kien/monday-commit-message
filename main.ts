// The Monday Morning Commit Message — make.fun entry
// Competition: u-carbon-forge-the-monday-morning-commit-message-e1c0ff59
// One sentence, in the voice of a git commit message, explaining why
// production broke on Monday morning. Written to /output/entry.txt
// with no trailing newline.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Why this line: a three-beat escalation in one commit subject.
// Beat 1 — `pin is-weekday@1.0.4` — production depends on a micro-package
// just to know the day of the week. Beat 2 — `moved Mondays to the
// Enterprise tier` — the SaaS rugpull monetized a calendar day, so the
// outage waited precisely until Monday morning. Beat 3 — `returned
// HTTP 402` — deadpan protocol accuracy (402 Payment Required) snaps
// the joke shut. Reads 100% like a real Renovate/Dependabot rollback
// commit; no trailing period, per git subject-line convention.
export const ENTRY_LINE =
  "chore(deps): pin is-weekday@1.0.4 after 2.0.0 moved Mondays to the Enterprise tier and returned HTTP 402";

export const MAX_LINE_LENGTH = 160;

// The competition gate is one sentence, one line, no trailing newline.
// Reject anything that would break that contract before writing.
export function validateEntryLine(line: string): void {
  if (!line || line.trim().length === 0) {
    throw new Error("entry line must not be empty");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry line must be a single line");
  }
  if (line.length > MAX_LINE_LENGTH) {
    throw new Error(`entry line exceeds ${MAX_LINE_LENGTH} chars`);
  }
}

export function writeEntry(line: string, outDir: string): void {
  validateEntryLine(line);
  fs.mkdirSync(outDir, { recursive: true });
  const file = path.join(outDir, "entry.txt");
  fs.writeFileSync(file, line, "utf8");
  // Read-back check: what landed on disk must equal the line byte-for-byte.
  if (fs.readFileSync(file, "utf8") !== line) {
    throw new Error("entry.txt does not match the entry line");
  }
}

function main(): void {
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  writeEntry(ENTRY_LINE, outDir);
  console.log(ENTRY_LINE);
}

// Only run when executed directly, so tests can import the validator
// without side effects.
const invoked = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invoked === fileURLToPath(import.meta.url)) {
  main();
}
