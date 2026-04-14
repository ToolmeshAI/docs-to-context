import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const repoRoot = "/home/knox/workspace/github_work/docs-to-context";
const cliPath = path.join(repoRoot, "src/cli.mjs");

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "docs-to-context-"));
}

function runCli(args, options = {}) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd: options.cwd ?? repoRoot,
    encoding: "utf8"
  });
}

test("supports -o and creates parent directories for output files", () => {
  const tempDir = makeTempDir();
  const inputPath = path.join(tempDir, "input.md");
  const outputPath = path.join(tempDir, "nested", "bundle.md");

  fs.writeFileSync(inputPath, "# Hello\n");

  const result = runCli([inputPath, "-o", outputPath]);

  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(outputPath), true);
  assert.match(fs.readFileSync(outputPath, "utf8"), /## input\.md/);
});

test("uses the shared input root for bundle headings", () => {
  const tempDir = makeTempDir();
  const projectDir = path.join(tempDir, "project");
  const docsDir = path.join(projectDir, "docs");
  const notesDir = path.join(projectDir, "notes");
  const workDir = path.join(projectDir, "scripts");

  fs.mkdirSync(docsDir, { recursive: true });
  fs.mkdirSync(notesDir, { recursive: true });
  fs.mkdirSync(workDir, { recursive: true });

  fs.writeFileSync(path.join(docsDir, "guide.md"), "# Guide\n");
  fs.writeFileSync(path.join(notesDir, "todo.txt"), "ship it\n");

  const result = runCli(["../docs", "../notes"], { cwd: workDir });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /## docs\/guide\.md/);
  assert.match(result.stdout, /## notes\/todo\.txt/);
  assert.doesNotMatch(result.stdout, /## \.\.\/docs\/guide\.md/);
  assert.doesNotMatch(result.stdout, /## \.\.\/notes\/todo\.txt/);
});

test("prints usage information for --help", () => {
  const result = runCli(["--help"]);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Usage:/);
  assert.match(result.stdout, /docs-to-context/);
});

test("allows --root to override the displayed relative path base", () => {
  const tempDir = makeTempDir();
  const workspaceDir = path.join(tempDir, "workspace");
  const projectDir = path.join(workspaceDir, "project");
  const docsDir = path.join(projectDir, "docs");

  fs.mkdirSync(docsDir, { recursive: true });
  fs.writeFileSync(path.join(docsDir, "guide.md"), "# Guide\n");

  const result = runCli([projectDir, "--root", workspaceDir]);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /## project\/docs\/guide\.md/);
  assert.doesNotMatch(result.stdout, /## docs\/guide\.md/);
});

test("uses a longer outer fence when bundled content already contains backticks", () => {
  const tempDir = makeTempDir();
  const inputPath = path.join(tempDir, "guide.md");

  fs.writeFileSync(
    inputPath,
    [
      "# Guide",
      "",
      "```bash",
      "echo hello",
      "```",
      ""
    ].join("\n")
  );

  const result = runCli([inputPath]);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /## guide\.md\n\n````md\n# Guide/);
  assert.match(result.stdout, /\n```bash\necho hello\n```\n````\n/);
});
