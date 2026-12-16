import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { organizations } from "../organizations.js";
import { client, html } from "../ui.js";

function fixture(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  sql.exec(readFileSync("schema.sql", "utf8"));
  for (const id of ["owner", "manager", "admin"]) {
    sql
      .prepare(
        "INSERT INTO users(id,email,password_hash,display_name,role) VALUES(?,?,'dummy',?,'admin')",
      )
      .run(id, id + "@example.invalid", id);
  }
  sql.exec(`INSERT INTO organizations(id,owner_user_id,name,slug,verified) VALUES('old','owner','Old','old',1);
    INSERT INTO events(id,title,organization_id) VALUES('history','Past','old');`);
  sql.exec(readFileSync("migrations/0008_organizations.sql", "utf8"));
  sql.exec(readFileSync("migrations/0012_approval_guards.sql", "utf8"));
  sql.exec(
    "INSERT INTO organization_reviewers VALUES('manager','manager'),('owner','founder')",
  );
  const db = {
    prepare: (q) => ({
      bind: (...args) => ({
        run: () => ({ meta: sql.prepare(q).run(...args) }),
        all: () => ({ results: sql.prepare(q).all(...args) }),
      }),
    }),
  };
  const call = (id, route, data) =>
    organizations({
      db,
      user: { id },
      route,
      req: new Request("https://test.invalid", {
        method: data ? "POST" : "GET",
        body: JSON.stringify(data),
      }),
      json: (body, status = 200) => ({ body, status }),
    });
  return { call, sql };
}

test("verified legacy organizations keep history but require human review", async (t) => {
  const { call, sql } = fixture(t);
  const event = { organization: "Old", title: "New" };
  assert.equal((await call("owner", "events", event)).status, 403);
  assert.equal(sql.prepare("SELECT count(*) n FROM events").get().n, 1);
  const review = { id: "old", decision: "approved", contacted: true };
  for (const id of ["admin", "owner"]) {
    assert.equal((await call(id, "organizations/review", review)).status, 404);
    assert.deepEqual((await call(id, "organizations")).body.queue, []);
  }
  assert.equal(
    (
      await call("manager", "organizations/review", {
        ...review,
        contacted: "true",
      })
    ).status,
    400,
  );
  assert.equal(
    (await call("manager", "organizations/review", review)).status,
    200,
  );
  assert.equal(
    (await call("manager", "organizations/review", review)).status,
    404,
  );
  assert.equal((await call("manager", "events", event)).status, 403);
  assert.equal((await call("owner", "events", event)).status, 201);
  assert.equal(
    sql.prepare("SELECT actor_user_id FROM audit_log").get().actor_user_id,
    "manager",
  );
});

test("pending and rejected requests cannot create organizations or events", async (t) => {
  const { call, sql } = fixture(t);
  const event = { organization: "Crew", title: "Jam" };
  const apply = () => call("owner", "organizations", { name: "Crew" });
  const {
    body: { id },
  } = await apply();
  assert.equal((await apply()).status, 409);
  assert.equal((await call("owner", "events", event)).status, 403);
  assert.equal(
    (
      await call("manager", "organizations/review", {
        id,
        decision: "rejected",
      })
    ).status,
    200,
  );
  assert.equal(sql.prepare("SELECT count(*) n FROM organizations").get().n, 1);
  const retry = await apply();
  assert.equal(
    (
      await call("manager", "organizations/review", {
        id: retry.body.id,
        decision: "approved",
        contacted: true,
      })
    ).status,
    200,
  );
  assert.equal((await call("owner", "events", event)).status, 201);
  assert.equal(sql.prepare("SELECT count(*) n FROM organizations").get().n, 2);
});

test("application quota and account controls", async (t) => {
  const { call } = fixture(t);
  for (let i = 0; i < 6; i++) {
    assert.equal(
      (await call("admin", "organizations", { name: "Crew " + i })).status,
      i < 5 ? 201 : 409,
    );
  }
  assert.match(html, /id="requestOrg"/);
  assert.doesNotThrow(() => new Function(client));
});
test("storage rejects preapproved applications, new organizations and events without review", (t) => {
  const { sql } = fixture(t);
  assert.throws(
    () =>
      sql.exec(
        "INSERT INTO organizations(id,name,slug,owner_user_id,verified) VALUES('x','X','x','admin',1)",
      ),
    /requires approval/,
  );
  assert.throws(
    () =>
      sql.exec(
        "INSERT INTO organization_requests VALUES('x','owner','X',0,'approved','manager',1,1)",
      ),
    /pending/,
  );
  assert.throws(
    () =>
      sql.exec(
        "INSERT INTO events(id,organization_id,title) VALUES('x','old','X')",
      ),
    /requires approval/,
  );
  assert.throws(
    () =>
      sql.exec(
        "UPDATE organization_requests SET applicant='admin' WHERE id='old'",
      ),
    /immutable/,
  );
});
test("two decisions cannot both succeed", async (t) => {
  const { call, sql } = fixture(t);
  const results = await Promise.all(
    ["approved", "rejected"].map((decision) =>
      call("manager", "organizations/review", {
        id: "old",
        decision,
        contacted: true,
      }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 404]);
  assert.equal(sql.prepare("SELECT count(*) n FROM audit_log").get().n, 1);
});
