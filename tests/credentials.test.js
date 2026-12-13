import test from "node:test";
import assert from "node:assert/strict";
import { pbkdf2Sync, randomUUID } from "node:crypto";
import { encodePassword, verifyPassword } from "../credentials.js";
test("legacy PBKDF2 checks before upgrading, without accepting unknown formats", async () => {
  const password = randomUUID(),
    salt = randomUUID();
  const legacy =
    salt +
    ":" +
    pbkdf2Sync(password, salt, 100000, 32, "sha256").toString("hex");
  const { ok, upgrade } = await verifyPassword(password, legacy);
  assert(ok);
  assert.equal(upgrade, "pbkdf2-sha256:100000:" + legacy);
  assert.deepEqual(await verifyPassword(password, upgrade), {
    ok: true,
    upgrade: undefined,
  });
  assert.equal((await verifyPassword(password + "x", legacy)).ok, false);
  assert.equal((await verifyPassword(password, "unknown:" + legacy)).ok, false);
  assert.notEqual(
    await encodePassword(password),
    await encodePassword(password),
  );
});

import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import worker from "../worker.js";
test("expired session cannot reach administrative operations even before cleanup", async (t) => {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  for (const file of ["schema.sql", "migrations/0006_runtime_tables.sql"])
    sql.exec(readFileSync(file, "utf8"));
  sql.exec(
    "INSERT INTO users(id,email,password_hash,display_name,role) VALUES('u','admin@example.invalid','dummy','Test','admin')",
  );
  const secret = randomUUID(),
    digest = createHash("sha256").update(secret).digest("hex");
  sql
    .prepare("INSERT INTO sessions VALUES(?,'u',?)")
    .run(digest, Date.now() + 60000);
  const DB = {
    prepare: (q) => ({
      bind: (...args) => ({ first: () => sql.prepare(q).get(...args) ?? null }),
    }),
  };
  const request = (route) =>
    worker.fetch(
      new Request("https://test.invalid/api/" + route, {
        headers: { cookie: "neos_session=" + secret },
      }),
      { DB },
    );
  assert.equal((await (await request("me")).json()).user.role, "admin");
  sql.exec("UPDATE sessions SET expires_at=0");
  assert.equal((await (await request("me")).json()).user, null);
  assert.equal((await request("admin/organizations")).status, 403);
});
