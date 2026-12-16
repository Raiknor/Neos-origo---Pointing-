import { readObject } from "./input.js";
import { validPortfolio } from "./blocks.js";

const denied = (json) => json({ error: "Portafolio no disponible" }, 404);
const access = `FROM ecosystems e LEFT JOIN portfolio_roles r ON e.id=r.space AND r.member=?
 WHERE e.id=? AND (e.owner_id=? OR r.permission IN ('edit','review'))`;
async function published(db, id, json) {
  const row = await db
    .prepare(
      `SELECT v.document,v.revision FROM portfolio_publications p
 JOIN ecosystems e ON e.id=p.space AND e.visibility='public'
 JOIN portfolio_versions v ON v.space=p.space AND v.revision=p.revision
 WHERE p.space=?`,
    )
    .bind(id)
    .first();
  return row
    ? json({ revision: row.revision, document: JSON.parse(row.document) })
    : denied(json);
}
async function read(db, id, actor, version, json) {
  const row = await db
    .prepare(
      `SELECT e.visibility,CASE WHEN e.owner_id=? THEN 'owner' ELSE r.permission END AS permission,
 (SELECT max(revision) FROM portfolio_versions WHERE space=e.id) AS latest,
 (SELECT revision FROM portfolio_publications WHERE space=e.id) AS published,
 (SELECT document FROM portfolio_versions WHERE space=e.id AND (? IS NULL OR revision=?) ORDER BY revision DESC LIMIT 1) AS document
 ${access}`,
    )
    .bind(actor, version, version, actor, id, actor)
    .first();
  if (!row || (version && !row.document)) return denied(json);
  return json({
    ...row,
    latest: row.latest ?? 0,
    document: row.document ? JSON.parse(row.document) : null,
  });
}
async function write(db, id, actor, b, json) {
  if (!validPortfolio(b.document))
    return json({ error: "Comprueba los bloques y el diseño" }, 400);
  const result = await db
    .prepare(
      `INSERT INTO portfolio_versions(space,revision,author,document)
 SELECT e.id,?,?,? FROM ecosystems e LEFT JOIN portfolio_roles r ON e.id=r.space AND r.member=?
 WHERE e.id=? AND (e.owner_id=? OR r.permission='edit')
 AND COALESCE((SELECT MAX(revision) FROM portfolio_versions WHERE space=e.id),0)=?`,
    )
    .bind(
      b.revision + 1,
      actor,
      JSON.stringify(b.document),
      actor,
      id,
      actor,
      b.revision,
    )
    .run();
  return result.meta.changes
    ? json({ revision: b.revision + 1 }, 201)
    : json(
        { error: "Versión o permiso modificado. Recarga el portafolio." },
        409,
      );
}
async function release(db, id, actor, b, json) {
  if (b.confirm !== true)
    return json({ error: "Confirma la publicación" }, 400);
  const result = await db
    .prepare(
      `INSERT INTO portfolio_publications(space,revision,publisher)
 SELECT e.id,?,? FROM ecosystems e WHERE e.id=? AND e.owner_id=? AND e.visibility='public'
 AND (SELECT MAX(revision) FROM portfolio_versions WHERE space=e.id)=?
 ON CONFLICT(space) DO UPDATE SET revision=excluded.revision,publisher=excluded.publisher,published_at=CURRENT_TIMESTAMP`,
    )
    .bind(b.revision, actor, id, actor, b.revision)
    .run();
  return result.meta.changes ? json({ published: b.revision }) : denied(json);
}
async function grant(db, id, actor, b, json) {
  if (
    typeof b.member !== "string" ||
    !["edit", "review", "remove"].includes(b.permission)
  )
    return json({ error: "Permiso inválido" }, 400);
  if (b.permission === "remove") {
    const revoke = await db
      .prepare(
        `DELETE FROM portfolio_roles WHERE member=? AND space=? AND EXISTS
    (SELECT 1 FROM ecosystems WHERE id=? AND owner_id=?)`,
      )
      .bind(b.member, id, id, actor)
      .run();
    return revoke.meta.changes ? json({ ok: true }) : denied(json);
  }
  if (typeof b.label !== "string" || !b.label.trim() || b.label.length > 48)
    return json({ error: "Nombre de rol inválido" }, 400);
  const result = await db
    .prepare(
      `INSERT INTO portfolio_roles(space,member,label,permission)
 SELECT e.id,m.user_id,?,? FROM ecosystems e JOIN ecosystem_members m ON e.id=m.ecosystem_id
 WHERE e.id=? AND e.owner_id=? AND m.user_id=? AND e.owner_id<>m.user_id
 ON CONFLICT(space,member) DO UPDATE SET label=excluded.label,permission=excluded.permission`,
    )
    .bind(b.label.trim(), b.permission, id, actor, b.member)
    .run();
  return result.meta.changes ? json({ ok: true }) : denied(json);
}
async function mutation(ctx, id, op) {
  const { db, user, req, json } = ctx;
  const actor = user.id;
  if (op === "withdraw") {
    const result = await db
      .prepare(
        `DELETE FROM portfolio_publications WHERE space=? AND EXISTS
    (SELECT 1 FROM ecosystems WHERE id=? AND owner_id=?)`,
      )
      .bind(id, id, actor)
      .run();
    return result.meta.changes ? json({ ok: true }) : denied(json);
  }
  const b = await readObject(req);
  if (op === "validate") {
    return validPortfolio(b.document)
      ? json({ valid: true })
      : json({ error: "Plantilla inválida" }, 400);
  }
  if (op === "role") return grant(db, id, actor, b, json);
  if (!Number.isSafeInteger(b.revision) || b.revision < 0)
    return json({ error: "Versión inválida" }, 400);
  if (op === "save") return write(db, id, actor, b, json);
  if (op === "publish") return release(db, id, actor, b, json);
  return denied(json);
}
export async function portfolio(ctx) {
  const { db, route, user, req, json } = ctx;
  const match =
    /^ecosystems\/([a-f0-9-]{36})\/portfolio(?:\/(public|validate|save|publish|withdraw|role|[1-9][0-9]{0,8}))?$/.exec(
      route,
    );
  if (!match) return;
  const [, id, op] = match;
  if (req.method === "GET" && op === "public") return published(db, id, json);
  if (!user) return denied(json);
  if (req.method === "POST") return mutation(ctx, id, op);
  if (req.method === "GET" && (!op || Number(op)))
    return read(db, id, user.id, op ? Number(op) : null, json);
  return denied(json);
}
