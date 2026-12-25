// Compiles and runs every C++ program in articles that mark their samples with
// ```text input / ```text output fences, and compares the real output.
// A ```cpp nocompile block is a fragment and is skipped.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const POSTS = "src/content/posts";
const CXX = process.env.CXX ?? "g++";
const FLAGS = ["-std=c++17", "-Wall", "-Wextra", "-Werror", "-g", "-fsanitize=address,undefined"];
const hasCompiler = spawnSync(CXX, ["--version"]).status === 0;

const run = (cmd, args, input = "") =>
  new Promise((resolve, reject) => {
    const child = execFile(cmd, args, { timeout: 60_000 }, (error, stdout, stderr) =>
      error ? reject(new Error(`${cmd}: ${stderr || error.message}`)) : resolve(stdout)
    );
    child.stdin.on("error", () => {}); // the program may exit before reading everything
    child.stdin.end(input);
  });
const clean = s => s.split("\n").map(l => l.trimEnd()).join("\n").trim();

for (const file of readdirSync(POSTS).filter(f => f.endsWith(".mdx"))) {
  const src = readFileSync(join(POSTS, file), "utf8");
  if (!src.includes("```text output")) continue;
  test(file, { concurrency: 4, skip: !hasCompiler && "no C++ compiler" }, async t => {
    const dir = mkdtempSync(join(tmpdir(), "snippets-"));
    try {
      const jobs = src.split(/^### /m).flatMap((section, i) => {
        const block = lang => section.match(new RegExp(`^\`\`\`${lang}\\n([\\s\\S]*?)^\`\`\``, "m"))?.[1];
        const code = block("cpp");
        if (code === undefined) return [];
        const title = section.split("\n")[0];
        return t.test(title, async () => {
          const expected = block("text output");
          assert.ok(expected !== undefined, "program has no ```text output sample");
          const base = join(dir, `s${i}`);
          writeFileSync(`${base}.cpp`, code);
          await run(CXX, [...FLAGS, `${base}.cpp`, "-o", base]);
          assert.equal(clean(await run(base, [], block("text input"))), clean(expected));
        });
      });
      assert.ok(jobs.length > 0);
      await Promise.all(jobs);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}
