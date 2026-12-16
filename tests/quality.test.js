import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import fc from "fast-check";
import { body } from "../input.js";

function run(t, code, extra = "") {
  const cwd = mkdtempSync(join(tmpdir(), "quality-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  mkdirSync(join(cwd, "scripts"));
  writeFileSync(join(cwd, "scripts/complexity.json"), "{}");
  writeFileSync(join(cwd, "worker.js"), code);
  writeFileSync(join(cwd, "other.js"), extra);
  return spawnSync(process.execPath, [resolve("scripts/quality.js")], {
    cwd,
    encoding: "utf8",
  });
}

test("arrow complexity counts concise, nested and block bodies independently", (t) => {
  const chain = "a && ".repeat(13) + "a";
  assert.equal(run(t, "const f=a=>" + "a && ".repeat(12) + "a").status, 0);
  for (const code of [
    "const f=a=>" + chain,
    "const f=a=>{return " + chain + "}",
    "function g(){return a=>" + chain + "}",
  ]) {
    const r = run(t, code);
    assert.notEqual(r.status, 0);
    assert.match(r.stderr, /complejidad 13/);
  }
});
test("quality gate rejects a cycle, duplicated body and external dependency", (t) => {
  assert.match(
    run(t, 'import "./other.js"', 'import "./worker.js"').stderr,
    /(worker|other)\.js -> (?:other|worker)\.js -> \1\.js/,
  );
  const duplicate = '()=>"' + "x".repeat(130) + '"';
  assert.match(
    run(t, "const a=" + duplicate + ",b=" + duplicate).stderr,
    /duplica/,
  );
  assert.match(run(t, 'import "node:fs"').stderr, /Dependencia externa/);
});
test("UTF-8 body limit holds across generated lengths", async () => {
  await fc.assert(
    fc.asyncProperty(fc.integer({ min: 3900, max: 4300 }), async (n) => {
      const data = JSON.stringify({ name: "🎤".repeat(n) });
      const parsed = await body(
        new Request("https://test.invalid", { method: "POST", body: data }),
      );
      assert.equal(parsed !== null, Buffer.byteLength(data) <= 16384);
    }),
    { seed: 3003, numRuns: 50 },
  );
});
