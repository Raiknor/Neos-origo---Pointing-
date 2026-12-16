import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { arena } from "../arena.js";
import { admin } from "../admin.js";

function setup(t) {
  const sql = new DatabaseSync(":memory:");
  t.after(() => sql.close());
  sql.exec(readFileSync("schema.sql", "utf8"));
  sql.exec(`
 INSERT INTO users(id,email,password_hash,display_name) VALUES('u','u@example.invalid','dummy','A');
 INSERT INTO organizations(id,owner_user_id,name,slug) VALUES('org','u','Crew','crew');
 INSERT INTO events(id,organization_id,title) VALUES('event','org','Jam');
 INSERT INTO battles(id,event_id,format,scoring_mode,rules_json,state)
 VALUES('b','event','1v1','Técnica','{"max":10,"criteria":["A","B"]}','judging');
 INSERT INTO competitors(id,stage_name) VALUES('a','Artista A'),('b','Artista B');
 INSERT INTO battle_competitors VALUES('b','a',1,1),('b','b',2,2);
 INSERT INTO rounds(id,battle_id,number,kind,duration_seconds) VALUES('r','b',1,'Libre',60);
 INSERT INTO judge_assignments(id,battle_id,access_token_hash,expires_at)
 VALUES('j','b','sample','2099-01-01T00:00:00Z');`);
  sql.exec(readFileSync("migrations/0013_ballot_scope.sql", "utf8"));
  const db = {
    prepare: (q) => ({
      bind: (...args) => ({
        first: () => sql.prepare(q).get(...args),
        all: () => ({ results: sql.prepare(q).all(...args) }),
        run: () => ({ meta: sql.prepare(q).run(...args) }),
      }),
    }),
    batch: (ops) => {
      sql.exec("BEGIN");
      try {
        const results = ops.map((op) => op.run());
        sql.exec("COMMIT");
        return results;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
  const call = (route, body, user) =>
    arena({
      db,
      route,
      user,
      hash: (x) => x,
      req: new Request("https://test.invalid", {
        method: body ? "POST" : "GET",
        body: JSON.stringify(body),
      }),
      json: (data, status = 200) => ({ data, status }),
    });
  const ballot = {
    code: "sample",
    round: "r",
    votes: [
      { id: "a", criteria: [8, 10], penalty: 1 },
      { id: "b", criteria: [5, 7], penalty: 0 },
    ],
  };
  return { call, sql, ballot, db };
}

test("secret ballots, criterion means and penalties survive publication only by owner", async (t) => {
  const { call, ballot } = setup(t);
  const owner = { id: "u" };
  const publish = "arena/event/b/publish";
  assert.equal((await call("result/b")).status, 404);
  assert.equal((await call(publish, {}, owner)).status, 409);
  const results = await Promise.all([
    call("judge", ballot),
    call("judge", ballot),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await call("result/b")).status, 404);
  assert.equal(
    (await call(publish, {}, { id: "other", role: "admin" })).status,
    404,
  );
  assert.equal((await call(publish, {}, owner)).status, 200);
  assert.deepEqual(
    (await call("result/b")).data.results.map((r) => r.score),
    [8, 6],
  );
  assert.equal((await call("judge", ballot)).status, 409);
});
test("administrator routes reject organizer privileges before reading private records", async () => {
  for (const route of [
    "admin/organizations",
    "admin/verify",
    "admin/watchlist",
    "admin/scouting",
  ]) {
    assert.equal(
      await admin({ route, user: { role: "organizer" }, json: (_, s) => s }),
      403,
    );
  }
});
test("revocation after lookup aborts the entire ballot and malformed votes fail validation", async (t) => {
  const { call, ballot, sql, db } = setup(t);
  assert.equal(
    (await call("judge", { ...ballot, votes: [null, null] })).status,
    400,
  );
  const batch = db.batch;
  db.batch = (ops) => {
    sql.exec("UPDATE judge_assignments SET revoked_at=CURRENT_TIMESTAMP");
    return batch(ops);
  };
  assert.equal((await call("judge", ballot)).status, 409);
  assert.equal(sql.prepare("SELECT count(*) n FROM ballots").get().n, 0);
  assert.equal((await call("judge", ballot)).status, 403);
});

test("simultaneous requests cannot create two replicas from one completed tie", async (t) => {
  const { call, ballot, sql } = setup(t);
  ballot.votes[1].criteria = [8, 8];
  assert.equal((await call("judge", ballot)).status, 200);
  const next = () =>
    call("arena/event/b/replica", { duration: 60 }, { id: "u" });
  const results = await Promise.all([next(), next()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal(sql.prepare("SELECT count(*) n FROM rounds").get().n, 2);
  assert.equal(
    (await call("arena/event/b/publish", {}, { id: "u" })).status,
    409,
  );
});
