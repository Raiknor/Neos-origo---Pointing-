// Organization requests are independent of public verification.
import { readObject } from "./input.js";

function label(value) {
  if (typeof value !== "string" || value.length > 100 || value.includes("\0"))
    return "";
  return value.trim();
}

async function apply(db, applicant, req, json) {
  const name = label((await readObject(req)).name);
  if (!name) return json({ error: "Nombre inválido" }, 400);
  const id = crypto.randomUUID();
  const now = Date.now();
  const result = await db
    .prepare(
      `
    INSERT INTO organization_requests(id,applicant,name,requested_at)
    SELECT ?,?,?,? WHERE NOT EXISTS (
      SELECT 1 FROM organization_requests WHERE applicant=? AND name=? AND decision<>'rejected'
    ) AND (SELECT count(*) FROM organization_requests WHERE applicant=? AND requested_at>?)<5
  `,
    )
    .bind(id, applicant, name, now, applicant, name, applicant, now - 86400000)
    .run();
  return result.meta.changes
    ? json({ id, decision: "pending" }, 201)
    : json(
        { error: "Solicitud existente o límite diario de cinco solicitudes" },
        409,
      );
}

async function review(db, actor, req, json) {
  const { id, decision, contacted } = await readObject(req);
  if (typeof id !== "string" || !["approved", "rejected"].includes(decision))
    return json({ error: "Decisión inválida" }, 400);
  if (decision === "approved" && contacted !== true)
    return json(
      { error: "Confirma el contacto directo antes de aprobar" },
      400,
    );
  const result = await db
    .prepare(
      `
    UPDATE organization_requests SET reviewer=?,decision=?,contacted=?,decided_at=?
    WHERE id=? AND decision='pending' AND applicant<>?
    AND EXISTS (SELECT 1 FROM organization_reviewers WHERE user_id=?)
  `,
    )
    .bind(
      actor,
      decision,
      Number(contacted === true),
      Date.now(),
      id,
      actor,
      actor,
    )
    .run();
  return result.meta.changes
    ? json({ ok: true })
    : json({ error: "Revisión no disponible" }, 404);
}

async function list(db, actor, json) {
  const { results: mine } = await db
    .prepare(
      `
    SELECT id,name,decision FROM organization_requests WHERE applicant=?
    ORDER BY requested_at DESC,id LIMIT 100
  `,
    )
    .bind(actor)
    .all();
  const { results: queue } = await db
    .prepare(
      `
    SELECT id,name,applicant FROM organization_requests WHERE decision='pending' AND applicant<>?
      AND EXISTS (SELECT 1 FROM organization_reviewers WHERE user_id=?)
    ORDER BY requested_at,id LIMIT 100
  `,
    )
    .bind(actor, actor)
    .all();
  return json({ mine, queue });
}

async function event(db, actor, req, json) {
  const data = await readObject(req);
  const name = label(data.organization);
  const title = label(data.title);
  if (!name || !title) return json({ error: "Completa ambos nombres" }, 400);
  const result = await db
    .prepare(
      `
    INSERT INTO events(id,organization_id,title)
    SELECT ?,o.id,? FROM organizations o JOIN organization_requests r ON r.id=o.id
    WHERE o.owner_user_id=? AND o.name=? AND r.applicant=o.owner_user_id
      AND r.name=o.name AND r.decision='approved'
    ORDER BY o.id LIMIT 1
  `,
    )
    .bind(crypto.randomUUID(), title, actor, name)
    .run();
  return result.meta.changes
    ? json({ ok: true }, 201)
    : json({ error: "Solicita primero la aprobación de tu organización" }, 403);
}

export async function organizations({ db, route, user, req, json }) {
  if (route === "events" && req.method === "POST")
    return event(db, user.id, req, json);
  if (route === "organizations/review" && req.method === "POST")
    return review(db, user.id, req, json);
  if (route !== "organizations") return;
  if (req.method === "GET") return list(db, user.id, json);
  if (req.method === "POST") return apply(db, user.id, req, json);
  return json({ error: "Método no permitido" }, 405, { Allow: "GET, POST" });
}
