import { readObject } from "./input.js";

const routes =
  /^ecosystems\/([a-f0-9-]{36})\/(invites|members)(?:\/([a-f0-9-]{36})\/(accept|cancel|decline|remove))?$/i;
const denied = (json) => json({ error: "Operación no disponible" }, 404);

async function issue(db, space, actor, req, json) {
  const { recipient, role = "member" } = await readObject(req);
  if (
    typeof recipient !== "string" ||
    !/^[a-f0-9-]{36}$/i.test(recipient) ||
    !["editor", "member"].includes(role) ||
    recipient === actor
  ) {
    return json({ error: "Destinatario o rol inválido" }, 400);
  }
  const now = Date.now();
  const expires = now + 86400000;
  const id = crypto.randomUUID();
  const result = await db
    .prepare(
      `
    INSERT INTO ecosystem_invites(id,ecosystem_id,issuer,recipient,role,expires_at)
    SELECT ?,e.id,e.owner_id,u.id,?,? FROM ecosystems e JOIN users u ON u.id=?
    WHERE e.id=? AND e.owner_id=? AND NOT EXISTS (
      SELECT 1 FROM ecosystem_members WHERE ecosystem_id=e.id AND user_id=u.id
    ) AND NOT EXISTS (
      SELECT 1 FROM ecosystem_invites WHERE ecosystem_id=e.id AND recipient=u.id
        AND accepted_at IS NULL AND cancelled_at IS NULL AND expires_at>?
    ) AND (SELECT count(*) FROM ecosystem_invites WHERE ecosystem_id=e.id AND expires_at>?) < 100
  `,
    )
    .bind(id, role, expires, recipient, space, actor, now, now)
    .run();
  return result.meta.changes
    ? json({ id, expires_at: expires }, 201)
    : denied(json);
}

async function change(db, space, actor, target, action) {
  const now = Date.now();
  if (action === "accept") {
    return db
      .prepare(
        `
      UPDATE ecosystem_invites SET accepted_at=?
      WHERE id=? AND ecosystem_id=? AND recipient=? AND expires_at>?
        AND cancelled_at IS NULL AND accepted_at IS NULL
        AND issuer=(SELECT owner_id FROM ecosystems WHERE id=?)
        AND NOT EXISTS (SELECT 1 FROM ecosystem_members WHERE ecosystem_id=? AND user_id=?)
    `,
      )
      .bind(now, target, space, actor, now, space, space, actor)
      .run();
  }
  if (action === "decline") {
    return db
      .prepare(
        `
      UPDATE ecosystem_invites SET cancelled_at=?,cancelled_by=?
      WHERE id=? AND ecosystem_id=? AND recipient=? AND expires_at>?
      AND accepted_at IS NULL AND cancelled_at IS NULL
    `,
      )
      .bind(now, actor, target, space, actor, now)
      .run();
  }
  if (action === "cancel") {
    return db
      .prepare(
        `
      UPDATE ecosystem_invites SET cancelled_at=?,cancelled_by=?
      WHERE id=? AND ecosystem_id=? AND accepted_at IS NULL AND cancelled_at IS NULL
      AND EXISTS (SELECT 1 FROM ecosystems WHERE id=? AND owner_id=?)
    `,
      )
      .bind(now, actor, target, space, space, actor)
      .run();
  }
  return db
    .prepare(
      `
    INSERT INTO membership_removals(id,actor,space,recipient,role)
    SELECT ?,?,m.ecosystem_id,m.user_id,m.role FROM ecosystem_members m
    JOIN ecosystems e ON e.id=m.ecosystem_id
    WHERE e.id=? AND m.user_id=? AND m.role IN ('member','editor')
      AND e.owner_id=? AND e.owner_id<>m.user_id
  `,
    )
    .bind(crypto.randomUUID(), actor, space, target, actor)
    .run();
}

export async function membership({ route, req, user, db, json }) {
  if (route === "ecosystems/invitations") return inbox(db, user, req, json);
  if (req.method === "GET") return roster(route, db, user, json);
  const match = routes.exec(route);
  if (!match) return;
  if (!user) return json({ error: "Inicia sesión" }, 401);
  const [, space, resource, target, action] = match;
  if (req.method !== "POST")
    return json({ error: "Método no permitido" }, 405, { Allow: "POST" });
  if ((resource === "members") !== (action === "remove")) return denied(json);
  if (!action) return issue(db, space, user.id, req, json);
  const result = await change(db, space, user.id, target, action);
  return result.meta.changes ? json({ ok: true }) : denied(json);
}

async function inbox(db, user, req, json) {
  if (!user) return json({ error: "Inicia sesión" }, 401);
  if (req.method !== "GET")
    return json({ error: "Método no permitido" }, 405, { Allow: "GET" });
  const { results } = await db
    .prepare(
      `
    SELECT i.id,i.ecosystem_id,e.name,i.role,i.expires_at FROM ecosystem_invites i
    JOIN ecosystems e ON e.id=i.ecosystem_id AND e.owner_id=i.issuer
    WHERE i.recipient=? AND i.cancelled_at IS NULL AND i.accepted_at IS NULL AND i.expires_at>?
    ORDER BY i.expires_at,i.id LIMIT 100
  `,
    )
    .bind(user.id, Date.now())
    .all();
  return json({ invitations: results });
}

async function roster(route, db, user, json) {
  const match = /^ecosystems\/([a-f0-9-]{36})\/members$/i.exec(route);
  if (!match) return;
  if (!user) return json({ error: "Inicia sesión" }, 401);
  const { results } = await db
    .prepare(
      `
    SELECT m.user_id,m.role FROM ecosystems e
    LEFT JOIN ecosystem_members m ON e.id=m.ecosystem_id AND m.role!='owner'
    WHERE e.id=? AND e.owner_id=? ORDER BY m.user_id LIMIT 100
  `,
    )
    .bind(match[1], user.id)
    .all();
  if (!results.length) return denied(json);
  return json({ members: results.filter((m) => m.user_id !== null) });
}
