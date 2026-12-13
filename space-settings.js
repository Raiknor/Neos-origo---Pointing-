import { readObject } from "./input.js";
const themes = new Set(["origo", "ocean", "forest"]);

export async function settings({ db, route, user, req, json }) {
  const match = /^ecosystems\/([a-f0-9-]{36})\/(settings|outbox)$/.exec(route);
  if (!match) return;
  if (!user) return json({ error: "Inicia sesión" }, 401);
  const [, id, part] = match;
  if (part === "outbox" && req.method === "GET") {
    const { results } = await db
      .prepare(
        `
      SELECT i.id,i.recipient,i.role FROM ecosystem_invites i JOIN ecosystems e ON e.id=i.ecosystem_id
      WHERE e.id=? AND e.owner_id=? AND i.accepted_at IS NULL AND i.cancelled_at IS NULL
        AND i.expires_at>? ORDER BY i.expires_at LIMIT 100`,
      )
      .bind(id, user.id, Date.now())
      .all();
    return json({ invitations: results });
  }
  if (part !== "settings" || req.method !== "POST")
    return json({ error: "Método no permitido" }, 405);
  return save(db, id, user, req, json);
}

async function save(db, id, user, req, json) {
  const { name, description, theme } = await readObject(req);
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 100 ||
    typeof description !== "string" ||
    description.length > 1000 ||
    !themes.has(theme)
  )
    return json({ error: "Configuración inválida" }, 400);
  const result = await db
    .prepare(
      "UPDATE ecosystems SET name=?,description=?,theme_json=? WHERE id=? AND owner_id=?",
    )
    .bind(
      name.trim(),
      description.trim(),
      JSON.stringify({ theme }),
      id,
      user.id,
    )
    .run();
  return result.meta.changes
    ? json({ ok: true })
    : json({ error: "Espacio no disponible" }, 404);
}
