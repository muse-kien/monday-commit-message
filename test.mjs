// Tests for the Monday Morning Commit Message entry.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EXPECTED =
  "chore(deps): pin is-weekday@1.0.4 after 2.0.0 moved Mondays to the Enterprise tier and returned HTTP 402";

function runMain(outDir) {
  return spawnSync(
    process.execPath,
    ["--experimental-strip-types", "main.ts"],
    {
      cwd: import.meta.dirname,
      env: { ...process.env, OUTPUT_DIR: outDir },
      encoding: "utf8",
    },
  );
}

function freshDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "carbon-commit-"));
}

test("entry line is exactly the recommended 104-char commit message", () => {
  assert.equal(EXPECTED.length, 104);
});

test("output file contains exactly the line, no trailing newline", () => {
  const dir = freshDir();
  const r = runMain(dir);
  assert.equal(r.status, 0, r.stderr);
  const bytes = fs.readFileSync(path.join(dir, "entry.txt"));
  assert.equal(bytes.length, 104);
  assert.equal(bytes.toString("utf8"), EXPECTED);
  assert.equal(bytes[bytes.length - 1], 0x32, "last byte must be '2' of HTTP 402");
  assert.ok(!bytes.includes(0x0a), "no newline byte allowed");
  assert.ok(!bytes.includes(0x0d), "no carriage return allowed");
});

test("output is a single line in conventional-commit voice", () => {
  assert.match(EXPECTED, /^(chore|fix|revert)\([a-z]+\): /);
  assert.ok(!EXPECTED.includes("\n"));
  assert.ok(!EXPECTED.endsWith("."));
});

test("output is deterministic across runs", () => {
  const d1 = freshDir();
  const d2 = freshDir();
  runMain(d1);
  runMain(d2);
  assert.equal(
    fs.readFileSync(path.join(d1, "entry.txt"), "utf8"),
    fs.readFileSync(path.join(d2, "entry.txt"), "utf8"),
  );
});

test("stdout prints the same line", () => {
  const dir = freshDir();
  const r = runMain(dir);
  assert.equal(r.stdout.trim(), EXPECTED);
});

test("exported ENTRY_LINE equals the expected line (source check)", () => {
  const src = fs.readFileSync(path.join(import.meta.dirname, "main.ts"), "utf8");
  assert.ok(src.includes(`export const ENTRY_LINE =\n  "${EXPECTED}"`));
});

test("validation rejects empty, whitespace-only, multi-line and over-long lines", () => {
  const dir = freshDir();
  const badLines = ["", "   ", "line one\nline two", "x".repeat(161)];
  for (const bad of badLines) {
    const probe = path.join(dir, "probe.ts");
    const src = fs
      .readFileSync(path.join(import.meta.dirname, "main.ts"), "utf8")
      .replace(
        /export const ENTRY_LINE =\n  "[^"]*";/,
        `export const ENTRY_LINE = ${JSON.stringify(bad)};`,
      );
    fs.writeFileSync(probe, src);
    const r = spawnSync(
      process.execPath,
      ["--experimental-strip-types", probe],
      {
        cwd: import.meta.dirname,
        env: { ...process.env, OUTPUT_DIR: path.join(dir, "out") },
        encoding: "utf8",
      },
    );
    assert.notEqual(r.status, 0, `should fail for ${JSON.stringify(bad)}`);
    assert.ok(
      !fs.existsSync(path.join(dir, "out", "entry.txt")),
      "no entry.txt may be written for an invalid line",
    );
  }
});

test("output file byte length equals line length (104 bytes, pure ASCII)", () => {
  const dir = freshDir();
  const r = runMain(dir);
  assert.equal(r.status, 0, r.stderr);
  const bytes = fs.readFileSync(path.join(dir, "entry.txt"));
  assert.equal(bytes.length, EXPECTED.length);
  assert.ok(bytes.every((b) => b < 128), "entry must be pure ASCII");
});
