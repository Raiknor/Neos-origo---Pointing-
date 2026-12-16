import { readObject } from "./input.js";

// Derive eligibility and the round number in the same write snapshot.
export async function replica({ db, battle, actor, req, json, fail }) {
  const { duration } = await readObject(req);
  if (!Number.isInteger(duration) || duration < 10 || duration > 600)
    return fail("Duración inválida");
  const result = await db
    .prepare(
      `
   WITH totals AS (
     SELECT bc.side, SUM(CAST(json_extract(v.scores_json,'$.total') AS REAL)-v.penalty) score
     FROM ballots v JOIN battle_competitors bc
       ON bc.battle_id=v.battle_id AND bc.competitor_id=v.competitor_id
     WHERE v.battle_id=? GROUP BY bc.side ORDER BY score DESC LIMIT 2
   )
   INSERT INTO rounds(id,battle_id,number,kind,duration_seconds)
   SELECT ?,b.id,1+(SELECT MAX(number) FROM rounds WHERE battle_id=b.id),'Réplica',?
   FROM battles b JOIN events e ON e.id=b.event_id JOIN organizations o ON o.id=e.organization_id
   WHERE b.id=? AND b.state='judging' AND o.owner_user_id=?
   AND (SELECT COUNT(*)=2 AND MAX(score)-MIN(score)<=0.000001 FROM totals)
   AND (SELECT COUNT(*) FROM ballots WHERE battle_id=b.id)=
     (SELECT COUNT(*) FROM rounds WHERE battle_id=b.id)*
     (SELECT COUNT(*) FROM battle_competitors WHERE battle_id=b.id)*
     (SELECT COUNT(*) FROM judge_assignments WHERE battle_id=b.id)
 `,
    )
    .bind(battle, crypto.randomUUID(), duration, battle, actor)
    .run();
  return result.meta.changes
    ? json({ ok: true })
    : fail("Se requiere votación abierta, empate y todos los votos", 409);
}
