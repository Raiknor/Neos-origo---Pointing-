// Pure, deterministic laboratory. No network, storage or identity services.
function requireRule(condition, message) {
  if (!condition) throw new TypeError(message);
}
const integer = (n, min, max) =>
  Number.isSafeInteger(n) && n >= min && n <= max;
function fields(obj, keys) {
  requireRule(
    obj &&
      typeof obj === "object" &&
      !Array.isArray(obj) &&
      Object.keys(obj).length === keys.length &&
      keys.every((k) => Object.hasOwn(obj, k)),
    "Campos no admitidos o incompletos",
  );
}
function name(value) {
  requireRule(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 64,
    "Identificador inválido",
  );
  return value.normalize("NFC");
}
function validateTeams(teams) {
  requireRule(
    Array.isArray(teams) && integer(teams.length, 2, 64),
    "Se necesitan entre 2 y 64 equipos",
  );
  const participants = new Set(),
    ids = new Set();
  for (const team of teams) {
    fields(team, ["id", "members"]);
    const id = name(team.id);
    requireRule(!ids.has(id), "Equipo repetido");
    ids.add(id);
    requireRule(
      Array.isArray(team.members) && integer(team.members.length, 1, 24),
      "Equipo vacío o demasiado grande",
    );
    for (const member of team.members) {
      const person = name(member);
      requireRule(!participants.has(person), "Participante duplicado");
      participants.add(person);
    }
  }
  return ids;
}
function validateBracket(bracket, seeds) {
  requireRule(
    Array.isArray(bracket) && bracket.length === seeds.size - 1,
    "Número de cruces incompatible",
  );
  const available = new Set(seeds),
    seen = new Set(seeds);
  for (const match of bracket) {
    fields(match, ["id", "left", "right"]);
    const id = name(match.id);
    requireRule(!seen.has(id), "Identificador de cruce repetido");
    requireRule(
      available.delete(name(match.left)) && available.delete(name(match.right)),
      "Origen desconocido, cíclico o utilizado dos veces",
    );
    available.add(id);
    seen.add(id);
  }
}
function validateCriteria(criteria) {
  requireRule(
    Array.isArray(criteria) && integer(criteria.length, 1, 12),
    "Cantidad de criterios inválida",
  );
  const labels = new Set();
  for (const c of criteria) {
    fields(c, ["label", "max", "weight"]);
    const label = name(c.label);
    requireRule(!labels.has(label), "Criterio duplicado");
    labels.add(label);
    requireRule(
      integer(c.max, 1, 1000) && integer(c.weight, 1, 100),
      "Escala o peso inválido",
    );
  }
}
export function validate(rules) {
  validateBase(rules, true);
}
export function validateBase(rules, knockout = false) {
  fields(rules, [
    "version",
    "teams",
    "criteria",
    ...(knockout ? ["bracket"] : []),
    "rounds",
    "lives",
    "replicas",
    "victory",
  ]);
  requireRule(rules.version === 1, "Versión no admitida");
  const teams = validateTeams(rules.teams);
  if (knockout) validateBracket(rules.bracket, teams);
  validateCriteria(rules.criteria);
  requireRule(
    integer(rules.rounds, 1, 20) &&
      integer(rules.lives, 1, 10) &&
      integer(rules.replicas, 0, 10),
    "Rondas, vidas o réplicas inválidas",
  );
  requireRule(
    ["points", "rounds"].includes(rules.victory),
    "Condición de victoria desconocida",
  );
}

function score(criteria, values) {
  requireRule(
    Array.isArray(values) && values.length === criteria.length,
    "Faltan criterios",
  );
  return criteria.reduce((sum, c, i) => {
    requireRule(integer(values[i], 0, c.max), "Puntuación fuera de escala");
    return sum + c.weight * values[i];
  }, 0);
}
export function exchange(rules, state, frame) {
  fields(frame, ["match", "left", "right"]);
  requireRule(frame.match === state.match, "Puntuación fuera de turno");
  const difference =
    score(rules.criteria, frame.left) - score(rules.criteria, frame.right);
  state.margin +=
    rules.victory === "rounds" ? Math.sign(difference) : difference;
  if (state.round < rules.rounds) {
    state.round++;
    return;
  }
  if (!state.margin) {
    if (state.replica === rules.replicas) state.status = "tie";
    else state.replica++;
    return;
  }
  const loser = state.margin > 0 ? 1 : 0;
  state.lives[loser]--;
  if (!state.lives[loser]) {
    state.status = "complete";
    state.winner = state.teams[1 - loser];
    return;
  }
  state.round = 1;
  state.replica = 0;
  state.margin = 0;
}
export function simulate(rules, frames = []) {
  validate(rules);
  requireRule(
    Array.isArray(frames) && frames.length <= 40000,
    "Secuencia de prueba inválida",
  );
  const winners = new Map(rules.teams.map((t) => [name(t.id), t.id]));
  const log = [];
  let cursor = 0;
  for (const match of rules.bracket) {
    const state = {
      status: "playing",
      match: match.id,
      teams: [winners.get(name(match.left)), winners.get(name(match.right))],
      lives: [rules.lives, rules.lives],
      round: 1,
      replica: 0,
      margin: 0,
    };
    while (state.status === "playing" && cursor < frames.length)
      exchange(rules, state, frames[cursor++]);
    log.push(state);
    if (state.status !== "complete") break;
    winners.set(name(match.id), state.winner);
  }
  requireRule(cursor === frames.length, "Hay puntuaciones después del cierre");
  const last = log.at(-1);
  return { status: last.status, winner: last.winner ?? null, log };
}
