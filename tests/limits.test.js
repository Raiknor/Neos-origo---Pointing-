import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { limitAuth } from "../limits.js";

test("shared login and registration quota resets and separates sources", async (t) => {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  sql.exec(readFileSync("migrations/0009_auth_limits.sql", "utf8"));
  const db = {
    prepare: (q) => ({
      bind:
        (...args) =>
        () => ({ meta: sql.prepare(q).run(...args) }),
    }),
    batch: (ops) => ops.map((op) => op()),
  };
  const call = (route, ip = "192.0.2.1", time = 1000, user) =>
    limitAuth(
      {
        db,
        route,
        user,
        hash: (s) => createHash("sha256").update(s).digest("hex"),
        json: (body, status, headers) =>
          Response.json(body, { status, headers }),
        req: new Request("https://test.invalid", {
          method: "POST",
          headers: { "CF-Connecting-IP": ip },
        }),
      },
      time,
    );
  for (let i = 0; i < 30; i++) assert.equal(await call("login"), undefined);
  const blocked = await call("register");
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get("Retry-After"), "59");
  assert.equal(await call("login", "192.0.2.2"), undefined);
  assert.equal(await call("logout"), undefined);
  for (let i = 0; i < 30; i++)
    assert.equal(await call("ecosystems/space/nodes"), undefined);
  assert.equal((await call("ecosystems")).status, 429);
  assert.equal(await call("organizations"), undefined);
  for (let i = 0; i < 24; i++)
    assert.equal(
      await call("events", "192.0.2.1", 1000, { id: "a" }),
      undefined,
    );
  assert.equal(
    (await call("events", "192.0.2.1", 1000, { id: "a" })).status,
    429,
  );
  assert.equal(await call("events", "192.0.2.1", 1000, { id: "b" }), undefined);
  assert.equal(await call("login", "192.0.2.1", 60000), undefined);
  const rows = sql.prepare("SELECT bucket FROM auth_limits").all();
  assert.equal(rows.length, 1);
  assert.match(rows[0].bucket, /^[a-f0-9]{64}$/);
});
