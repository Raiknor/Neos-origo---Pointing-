import { readObject } from "./input.js";

const editable = `EXISTS (
  SELECT 1 FROM ecosystems e LEFT JOIN ecosystem_members m
  ON m.ecosystem_id=e.id AND m.user_id=?
  WHERE e.id=? AND (e.owner_id=? OR m.role IN ('admin','editor'))
)`;

// UNION terminates even for malformed legacy graphs. Each edge stays in the same space.
const validParent = `(? IS NULL OR (
  EXISTS(SELECT 1 FROM ecosystem_nodes WHERE ecosystem_id=? AND id=? AND archived=0)
  AND NOT EXISTS (
    WITH RECURSIVE ancestors(id,parent_id) AS (
      SELECT id,parent_id FROM ecosystem_nodes WHERE ecosystem_id=? AND id=?
      UNION
      SELECT n.id,n.parent_id FROM ecosystem_nodes n JOIN ancestors a ON n.id=a.parent_id
      WHERE n.ecosystem_id=?
    ) SELECT 1 FROM ancestors WHERE id=?
  )
))`;

function validEdit({ title, position, parent_id: parent }) {
  return (
    typeof title === "string" &&
    title.trim().length > 0 &&
    title.length <= 100 &&
    Number.isSafeInteger(position) &&
    position >= 0 &&
    position <= 100000 &&
    (parent === null ||
      (typeof parent === "string" && /^[a-f0-9-]{36}$/i.test(parent)))
  );
}

async function update(db, space, node, actor, action, b) {
  const where = " WHERE ecosystem_id=? AND id=? AND revision=? AND " + editable;
  const keys = [space, node, b.revision, actor, space, actor];
  const change = "UPDATE ecosystem_nodes SET revision=revision+1,changed_by=?,";
  if (action === "edit") {
    const parent = b.parent_id;
    return db
      .prepare(
        change +
          "title=?,position=?,parent_id=?" +
          where +
          " AND archived=0 AND " +
          validParent,
      )
      .bind(
        actor,
        b.title.trim(),
        b.position,
        parent,
        ...keys,
        parent,
        space,
        parent,
        space,
        parent,
        space,
        node,
      )
      .run();
  }
  if (action === "archive") {
    return db
      .prepare(
        change +
          "archived=1" +
          where +
          ` AND archived=0 AND NOT EXISTS (
      SELECT 1 FROM ecosystem_nodes WHERE ecosystem_id=? AND parent_id=? AND archived=0)`,
      )
      .bind(actor, ...keys, space, node)
      .run();
  }
  return db
    .prepare(
      change +
        "archived=0" +
        where +
        ` AND archived=1 AND
    (parent_id IS NULL OR parent_id IN (SELECT id FROM ecosystem_nodes WHERE ecosystem_id=? AND archived=0))`,
    )
    .bind(actor, ...keys, space)
    .run();
}

export async function nodeActions({ db, route, req, user, json }) {
  const trash = /^ecosystems\/([a-f0-9-]{36})\/archive$/.exec(route);
  if (trash && req.method === "GET") return archive(db, trash[1], user, json);
  const match =
    /^ecosystems\/([a-f0-9-]{36})\/nodes\/([a-f0-9-]{36})\/(edit|archive|restore|history)$/.exec(
      route,
    );
  if (!match) return;
  if (!user) return json({ error: "Inicia sesión" }, 401);
  const [, space, node, action] = match;
  if (action === "history" && req.method === "GET")
    return history(db, space, node, user.id, json);
  if (req.method !== "POST" || action === "history")
    return json({ error: "Método no permitido" }, 405);
  return mutate(db, space, node, action, req, user, json);
}

async function mutate(db, space, node, action, req, user, json) {
  const data = await readObject(req);
  if (
    !Number.isSafeInteger(data.revision) ||
    data.revision < 1 ||
    (action === "edit" && !validEdit(data))
  )
    return json({ error: "Edición inválida" }, 400);
  const result = await update(db, space, node, user.id, action, data);
  if (!result.meta.changes)
    return json({ error: "Revisa versión, permisos y jerarquía" }, 409);
  return json({ revision: data.revision + 1 });
}

async function history(db, space, node, actor, json) {
  const { results } = await db
    .prepare(
      `
    SELECT revision,changed_by,changed_at,state FROM node_versions
    WHERE ecosystem_id=? AND node_id=? AND ${editable} ORDER BY revision DESC LIMIT 50
  `,
    )
    .bind(space, node, actor, space, actor)
    .all();
  return json({
    versions: results.map((v) => ({ ...v, state: JSON.parse(v.state) })),
  });
}

async function archive(db, space, user, json) {
  if (!user) return json({ error: "Inicia sesión" }, 401);
  const { results } = await db
    .prepare(
      `
    SELECT id,title,revision,parent_id FROM ecosystem_nodes
    WHERE ecosystem_id=? AND archived=1 AND ${editable} ORDER BY id LIMIT 500
  `,
    )
    .bind(space, user.id, space, user.id)
    .all();
  return json({ nodes: results });
}
