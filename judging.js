import { limitJudge } from "./limits.js";
import { readObject } from "./input.js";
export async function judge({ req, db, hash, one, rows, fail, json, id }) {
  const b = await readObject(req);
  if (typeof b.code !== "string") return fail("Código requerido");
  const j = await one(
    "SELECT j.id,j.battle_id,b.state,b.rules_json FROM judge_assignments j JOIN battles b ON b.id=j.battle_id WHERE j.access_token_hash=? AND j.revoked_at IS NULL AND j.expires_at>?",
    await hash(b.code),
    new Date().toISOString(),
  );
  const limited = await limitJudge(
    { db, req, json, hash },
    j?.id,
    Boolean(b.votes),
  );
  if (limited) return limited;
  if (!j) return fail("Invitación inválida", 403);
  const participants = await rows(
    "SELECT c.id,c.stage_name,bc.side FROM battle_competitors bc JOIN competitors c ON c.id=bc.competitor_id WHERE bc.battle_id=? ORDER BY bc.side,bc.position",
    j.battle_id,
  );
  const rounds = await rows(
    "SELECT id,number,kind,duration_seconds FROM rounds WHERE battle_id=? ORDER BY number",
    j.battle_id,
  );
  if (!b.votes)
    return json({
      participants,
      rounds,
      state: j.state,
      rules: JSON.parse(j.rules_json),
      timer: await one(
        "SELECT round_number,ends_at FROM battle_timers WHERE battle_id=?",
        j.battle_id,
      ),
      submitted: await rows(
        "SELECT round_id,competitor_id FROM ballots WHERE judge_assignment_id=?",
        j.id,
      ),
    });
  if (j.state !== "judging") return fail("Votación cerrada", 409);
  if (
    !Array.isArray(b.votes) ||
    b.votes.some((v) => !v || typeof v.id !== "string")
  )
    return fail("Votación incompleta");
  return submit({ b, j, rounds, participants, fail, id, db, json });
}
async function submit({ b, j, rounds, participants, fail, id, db, json }) {
  const r = rounds.find((x) => x.id === b.round);
  if (
    !r ||
    b.votes.length !== participants.length ||
    new Set(b.votes.map((v) => v.id)).size !== participants.length
  )
    return fail("Votación incompleta");
  const rules = JSON.parse(j.rules_json);
  const error = validate(b.votes, participants, rules);
  if (error) return fail(error);
  const statements = b.votes.map((v) =>
    db
      .prepare(
        "INSERT INTO ballots(id,battle_id,round_id,judge_assignment_id,competitor_id,scores_json,penalty) SELECT ?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM battles WHERE id=? AND state='judging')",
      )
      .bind(
        id(),
        j.battle_id,
        r.id,
        j.id,
        v.id,
        JSON.stringify({
          total: v.score,
          criteria: rules.criteria
            ? Object.fromEntries(
                rules.criteria.map((k, i) => [k, v.criteria[i]]),
              )
            : null,
        }),
        v.penalty,
        j.battle_id,
      ),
  );
  try {
    const result = await db.batch(statements);
    if (result.some((x) => !x.meta.changes))
      return fail("Votación cerrada", 409);
  } catch {
    return fail("Ronda ya enviada o no disponible", 409);
  }
  return json({ ok: true });
}
function validate(votes, participants, rules) {
  for (const v of votes) {
    if (rules.criteria) {
      if (
        !Array.isArray(v.criteria) ||
        v.criteria.length !== rules.criteria.length ||
        v.criteria.some((x) => !Number.isFinite(x) || x < 0 || x > rules.max)
      )
        return "Criterios incompletos o inválidos";
      v.score = v.criteria.reduce((a, b) => a + b, 0) / v.criteria.length;
    }
    if (!validScore(v, participants, rules.max)) return "Puntuación inválida";
  }
}
function validScore(v, participants, max) {
  return (
    participants.some((p) => p.id === v.id) &&
    Number.isFinite(v.score) &&
    v.score >= 0 &&
    v.score <= max &&
    Number.isFinite(v.penalty) &&
    v.penalty >= 0 &&
    v.penalty <= v.score
  );
}
