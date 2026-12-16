import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import fc from "fast-check";
import { simulate, validate } from "../public/lab/engine.js";

const example = () =>
  JSON.parse(readFileSync("public/lab/example.json", "utf8"));
test("asymmetric teams play a weighted tie and a decisive replica without mutating input", () => {
  const { rules, frames } = example(),
    before = structuredClone(rules);
  const partial = simulate(rules, frames.slice(0, 1));
  assert.equal(partial.log[0].replica, 1);
  assert.equal(partial.winner, null);
  assert.equal(simulate(rules, frames).winner, "Sur");
  assert.deepEqual(before, rules);
  rules.replicas = 0;
  assert.equal(simulate(rules, frames.slice(0, 1)).status, "tie");
  assert.throws(() => simulate(rules, frames), /cierre/);
});
test("winners advance through a bracket and impossible seed references are rejected", () => {
  const { rules, frames } = example();
  rules.teams.push({ id: "Este", members: ["E"] });
  rules.bracket.push({ id: "Extra", left: "Final", right: "Este" });
  const result = simulate(rules, [...frames, { ...frames[1], match: "Extra" }]);
  assert.equal(result.winner, "Sur");
  assert.deepEqual(result.log[1].teams, ["Sur", "Este"]);
  for (const id of ["Sur", "Extra", "Inexistente"]) {
    rules.bracket[1].left = id;
    assert.throws(() => validate(rules), /Origen/);
  }
});
test("generative lives and asymmetry preserve score symmetry and cannot erase an active team early", () => {
  fc.assert(
    fc.property(
      fc.integer({ min: 1, max: 10 }),
      fc.integer({ min: 1, max: 20 }),
      fc.integer({ min: 1, max: 24 }),
      fc.boolean(),
      (lives, rounds, size, points) => {
        const { rules, frames } = example();
        rules.lives = lives;
        rules.rounds = rounds;
        rules.victory = points ? "points" : "rounds";
        rules.teams[1].members = Array.from(
          { length: size },
          (_, i) => "p" + i,
        );
        const win = Array(rounds * lives).fill(frames[1]);
        const reverse = win.map((f) => ({
          ...f,
          left: f.right,
          right: f.left,
        }));
        assert.equal(simulate(rules, win.slice(1)).winner, null);
        assert.equal(simulate(rules, win).winner, "Sur");
        assert.equal(simulate(rules, reverse).winner, "Norte");
      },
    ),
    { numRuns: 100, seed: 404 },
  );
});
test("generated out-of-range scores and unrelated popularity data cannot enter the rules", () => {
  fc.assert(
    fc.property(fc.integer({ min: 11, max: 100000 }), (n) => {
      const { rules, frames } = example();
      frames[0].left[0] = n;
      assert.throws(() => simulate(rules, frames), /escala/);
      assert.throws(() => validate({ ...rules, popularity: n }), /Campos/);
      rules.teams[1].members.push("Sur 1");
      assert.throws(() => validate(rules), /duplicado/);
    }),
    { seed: 405 },
  );
});

import { tournament } from "../public/lab/stages.js";
function setup(count) {
  const { rules } = example();
  delete rules.bracket;
  rules.teams = Array.from({ length: count }, (_, i) => ({
    id: "T" + i,
    members: ["MC" + i],
  }));
  return rules;
}
const stage = { mode: "league", groups: 1, seed: null, bonus: 0 };
const results = (n) =>
  Array.from({ length: n }, (_, i) => ({
    match: "M" + (i + 1),
    left: [10, 10],
    right: [0, 0],
  }));
test("Liga reproducible sin cruces repetidos", () => {
  fc.assert(
    fc.property(fc.integer({ min: 2, max: 12 }), fc.nat(), (n, seed) => {
      const run = () =>
        tournament(setup(n), { ...stage, seed }, results((n * (n - 1)) / 2));
      const a = run();
      assert.deepEqual(a, run());
      assert.equal(a.status, "complete");
      assert.equal(
        new Set(a.log.map((m) => [...m.teams].sort().join("/"))).size,
        (n * (n - 1)) / 2,
      );
    }),
  );
});
test("Liga empatada sin ganador y grupos con final", () => {
  const frames = results(3);
  frames[1].left = [0, 0];
  frames[1].right = [10, 10];
  assert.equal(tournament(setup(3), stage, frames).status, "tie");
  const final = tournament(
    setup(4),
    { ...stage, mode: "hybrid", groups: 2 },
    results(3),
  );
  assert.deepEqual(final.log[2].teams, ["T0", "T1"]);
  assert.equal(final.winner, "T0");
});
test("Dos derrotas para salir incluso si el invicto pierde la final", () => {
  const frames = results(3);
  frames[1].left = [0, 0];
  frames[1].right = [10, 10];
  assert.equal(
    tournament(setup(2), { ...stage, mode: "double" }, frames).winner,
    "T0",
  );
  const game = tournament(
    setup(4),
    { ...stage, mode: "single", bonus: 1 },
    results(2),
  );
  assert.deepEqual(game.log[2].lives, [2, 2]);
});
test("Rechaza fases y condiciones contradictorias", () => {
  for (const invalid of [
    { bonus: 1 },
    { groups: 2 },
    { mode: "hybrid" },
    { mode: "fake" },
    { seed: -1 },
  ])
    assert.throws(() => tournament(setup(4), { ...stage, ...invalid }));
  assert.throws(() => tournament(example().rules, stage));
});
