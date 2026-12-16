import { exchange, validateBase } from "./engine.js";

// Seeded rehearsal only. Never use this draw to allocate official places.
function draw(teams, seed) {
  const ids = teams.map((t) => t.id);
  if (seed === null) return ids;
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 4294967295)
    throw Error("Semilla inválida");
  for (let i = ids.length - 1; i > 0; i--) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const j = Math.floor((seed / 4294967296) * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
function check(stage, count) {
  if (
    !stage ||
    Object.keys(stage).sort().join() !== "bonus,groups,mode,seed" ||
    !["league", "hybrid", "double", "single"].includes(stage.mode)
  )
    throw Error("Fase desconocida");
  checkLimits(stage, count);
}
function checkLimits({ mode, groups, bonus }, count) {
  if (
    !Number.isInteger(groups) ||
    groups < 1 ||
    groups * 2 > count ||
    (mode === "hybrid" ? groups < 2 : groups !== 1)
  )
    throw Error("Grupos incompatibles");
  if (
    !Number.isInteger(bonus) ||
    bonus < 0 ||
    bonus > 3 ||
    (bonus && ["league", "hybrid"].includes(mode))
  )
    throw Error("Bonificación incompatible");
}
function league(ids, play, table) {
  const rows = ids.map((team) => ({ team, wins: 0 }));
  table.push(rows);
  for (const [i, left] of rows.entries()) {
    for (const right of rows.slice(i + 1)) {
      const winner = play(left.team, right.team);
      if (!winner) return null;
      (winner === left.team ? left : right).wins++;
    }
  }
  rows.sort((a, b) => b.wins - a.wins);
  return rows[0].wins === rows[1].wins ? null : rows[0].team;
}
function knockout(ids, play, double) {
  const losses = new Map(ids.map((id) => [id, 0]));
  let pool = ids;
  while (pool.length > 1) {
    const next = [];
    for (let i = 0; i < pool.length; i += 2) {
      const left = pool[i],
        right = pool[i + 1];
      if (!right) {
        next.push(left);
        continue;
      }
      const winner = play(left, right);
      if (!winner) return null;
      next.push(winner);
      const loser = winner === left ? right : left;
      losses.set(loser, losses.get(loser) + 1);
      if (double && losses.get(loser) < 2) next.push(loser);
    }
    pool = next.sort(
      (a, b) =>
        losses.get(a) - losses.get(b) || ids.indexOf(a) - ids.indexOf(b),
    );
  }
  return pool[0];
}
function compete(ids, stage, play, table) {
  if (stage.mode === "league") return league(ids, play, table);
  if (stage.mode === "hybrid") {
    const finalists = [];
    for (let i = 0; i < stage.groups; i++) {
      const winner = league(
        ids.filter((_, j) => j % stage.groups === i),
        play,
        table,
      );
      if (!winner) return null;
      finalists.push(winner);
    }
    return knockout(finalists, play, false);
  }
  return knockout(ids, play, stage.mode === "double");
}
export function tournament(rules, stage, frames = []) {
  validateBase(rules);
  check(stage, rules.teams.length);
  if (!Array.isArray(frames) || frames.length > 40000)
    throw Error("Secuencia inválida");
  const ids = draw(rules.teams, stage.seed);
  const log = [],
    table = [],
    bank = new Map();
  let cursor = 0;
  function play(left, right) {
    const teams = [left, right];
    const lives = teams.map((id) => bank.get(id) ?? rules.lives);
    const state = {
      teams,
      lives,
      match: "M" + (log.length + 1),
      status: "playing",
      round: 1,
      replica: 0,
      margin: 0,
    };
    log.push(state);
    while (state.status === "playing" && cursor < frames.length)
      exchange(rules, state, frames[cursor++]);
    if (!state.winner) return null;
    if (stage.bonus) {
      bank.set(state.winner, Math.min(10, Math.max(...lives) + stage.bonus));
      bank.delete(state.winner === left ? right : left);
    }
    return state.winner;
  }
  const winner = compete(ids, stage, play, table);
  if (cursor !== frames.length) throw Error("Puntuaciones sobrantes");
  const last = log.at(-1);
  return {
    winner,
    log,
    table,
    status: winner
      ? "complete"
      : last.status === "complete"
        ? "tie"
        : last.status,
  };
}
