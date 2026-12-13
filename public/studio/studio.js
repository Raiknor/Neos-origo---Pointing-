import { add, api, button, el, form, row, run } from "./dom.js";

const kinds = {
  page: "Página",
  section: "Sección",
  event: "Evento",
  gallery: "Galería",
  profile: "Perfil",
  link: "Enlace",
};
const roles = {
  owner: "Propietario",
  editor: "Editor",
  admin: "Administrador",
  member: "Miembro",
};
const modes = {
  private: "Privado",
  invite: "Por invitación",
  public: "Público",
};
const spacePath = (id) => "ecosystems/" + id;
const nodePath = (id, n) => spacePath(id) + "/nodes/" + n.id;
const themes = [
  ["origo", "Rojo Origo"],
  ["ocean", "Azul noche"],
  ["forest", "Verde bosque"],
];
const home = el("home"),
  view = el("view");
let generation = 0;

async function dashboard(selected) {
  const ticket = ++generation;
  const { user } = await api("me");
  if (!user) return welcome();
  const [{ ecosystems }, { invitations }] = await Promise.all([
    api("ecosystems"),
    api("ecosystems/invitations"),
  ]);
  if (ticket !== generation) return;
  el("create").hidden = false;
  el("create").onclick = run(create);
  home.replaceChildren();
  el("notice").textContent = ecosystems.length
    ? "Elige un espacio para trabajar."
    : "Crea tu primer espacio o acepta una invitación.";
  const id = selected || ecosystems[0]?.id;
  const choices = add(home, "div", "", "choices");
  for (const item of ecosystems)
    button(choices, item.name, () => dashboard(item.id), item.id === id);
  for (const invite of invitations) {
    const actions = row(
      home,
      invite.name,
      "Invitación · " + roles[invite.role],
    );
    button(actions, "Rechazar", async () => {
      await api(
        spacePath(invite.ecosystem_id) + "/invites/" + invite.id + "/decline",
        {},
      );
      await dashboard(id);
    });
    button(actions, "Aceptar", async () => {
      await api(
        spacePath(invite.ecosystem_id) + "/invites/" + invite.id + "/accept",
        {},
      );
      await dashboard(invite.ecosystem_id);
    });
  }
  const contact = add(home, "details");
  add(contact, "summary", "Mi identificador para invitaciones");
  add(contact, "p", user.id);
  el("workspace").hidden = !id;
  if (id) await openSpace(id);
}
function welcome() {
  home.replaceChildren();
  el("workspace").hidden = true;
  el("create").hidden = true;
  el("notice").textContent =
    "Inicia sesión para guardar cambios o colaborar con tu gente.";
  const links = add(home, "div", "", "choices");
  add(links, "a", "Iniciar sesión").href = "/login";
  add(links, "a", "Crear cuenta").href = "/register";
  cover(
    {
      name: "Círculo abierto",
      visibility: "private",
      description:
        "Ejemplo ficticio · Un espacio para escribir, improvisar y compartir.",
    },
    true,
  );
  el("tools").replaceChildren();
  view.replaceChildren();
  add(view, "h2", "Vista de ejemplo");
  row(view, "Bitácora del crew", "01 / Página");
  row(view, "Sesiones de improvisación", "02 / Sección", 1);
}
function create() {
  form(
    "Nuevo espacio",
    [
      ["name", "Nombre"],
      ["description", "Descripción"],
      [
        "visibility",
        "Visibilidad permanente · En público se muestran todos los módulos",
        "private",
        Object.entries(modes),
      ],
    ],
    async (data) => {
      const { id } = await api("ecosystems", data);
      await dashboard(id);
    },
    "Crear espacio",
  );
}
function cover(space, demo = false) {
  document.documentElement.dataset.theme = space.theme || "origo";
  el("workspace").hidden = false;
  el("title").textContent = space.name;
  el("description").textContent = space.description;
  el("mode").textContent = demo
    ? "CAOS NOVA / DEMO"
    : modes[space.visibility] + " / " + roles[space.role];
}
async function openSpace(id, tab = "Módulos") {
  const ticket = ++generation;
  const { ecosystem: space, nodes } = await api(spacePath(id));
  if (ticket !== generation) return;
  cover(space);
  const editable = ["owner", "admin", "editor"].includes(space.role);
  if (!editable) tab = "Vista previa";
  const tabs = editable ? ["Módulos", "Archivo"] : [];
  if (space.role === "owner") tabs.push("Equipo", "Ajustes");
  tabs.push("Vista previa");
  const tools = el("tools");
  tools.replaceChildren();
  for (const name of tabs)
    button(tools, name, () => openSpace(id, name), tab === name);
  add(tools, "a", "Portafolio").href = "/portfolio/?space=" + id;
  const panel = document.createElement("div");
  view.replaceChildren(panel);
  if (tab === "Equipo") await team(panel, id);
  else if (tab === "Archivo") await archived(panel, id);
  else if (tab === "Ajustes") settings(panel, space);
  else modules(panel, space, nodes, tab === "Módulos");
  if (ticket === generation && !document.querySelector("dialog[open]"))
    view.focus({ preventScroll: true });
}
function settings(panel, space) {
  add(panel, "h2", "Identidad del espacio");
  add(panel, "p", "La visibilidad se conserva al cambiar el diseño.");
  button(panel, "Editar identidad", () =>
    form(
      "Identidad",
      [
        ["name", "Nombre", space.name],
        ["description", "Descripción", space.description],
        ["theme", "Tema", space.theme || "origo", themes],
      ],
      async (data) => {
        await api(spacePath(space.id) + "/settings", data);
        await dashboard(space.id);
      },
    ),
  );
}
function modules(panel, space, nodes, editable) {
  const top = add(panel, "div", "", "bar");
  add(top, "h2", editable ? "Estructura" : "Vista previa");
  if (editable) button(top, "＋ Añadir módulo", () => editor(space.id, nodes));
  if (space.visibility === "public" && editable)
    add(panel, "p", "Los cambios son públicos al guardar.");
  if (!nodes.length) add(panel, "p", "Este espacio todavía no tiene módulos.");
  const seen = new Set();
  function walk(parent, depth) {
    for (const n of nodes.filter((n) => n.parent_id === parent)) {
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      const actions = row(
        panel,
        n.title,
        kinds[n.kind] + " · Nivel " + (depth + 1),
        depth,
      );
      if (editable) {
        button(actions, "Editar", () => editor(space.id, nodes, n));
        button(actions, "Historial", () => history(panel, space.id, n));
        button(actions, "Archivar", () => change(space.id, n, "archive"));
      }
      walk(n.id, depth + 1);
    }
  }
  walk(null, 0);
}
function editor(id, nodes, current) {
  const fields = [["title", "Título", current?.title || ""]];
  if (!current) fields.push(["kind", "Tipo", "page", Object.entries(kinds)]);
  fields.push(
    [
      "parent_id",
      "Dentro de",
      current?.parent_id || "",
      [
        ["", "Raíz"],
        ...nodes
          .filter((n) => n.id !== current?.id)
          .map((n) => [n.id, n.title]),
      ],
    ],
    ["position", "Posición", current?.position ?? 0],
  );
  form(current ? "Editar módulo" : "Añadir módulo", fields, async (data) => {
    const path = current
      ? nodePath(id, current) + "/edit"
      : spacePath(id) + "/nodes";
    await api(path, {
      ...data,
      position: Number(data.position),
      parent_id: data.parent_id || null,
      revision: current?.revision,
    });
    await openSpace(id);
  });
}
async function change(id, n, action) {
  await api(nodePath(id, n) + "/" + action, { revision: n.revision });
  await openSpace(id, action === "restore" ? "Archivo" : "Módulos");
}
async function archived(panel, id) {
  const { nodes } = await api(spacePath(id) + "/archive");
  add(panel, "h2", "Archivo");
  add(
    panel,
    "p",
    nodes.length
      ? "Restaura primero los módulos superiores."
      : "El archivo está vacío.",
  );
  for (const n of nodes)
    button(row(panel, n.title, "Versión " + n.revision), "Restaurar", () =>
      change(id, n, "restore"),
    );
}
async function history(panel, id, n) {
  const { versions } = await api(nodePath(id, n) + "/history");
  panel.replaceChildren();
  add(panel, "h2", "Historial · " + n.title);
  button(panel, "Volver a módulos", () => openSpace(id));
  row(panel, n.title, "Actual · v" + n.revision);
  for (const v of versions)
    row(
      panel,
      v.state.title,
      "v" +
        v.revision +
        " · " +
        v.changed_at +
        " UTC · Posición " +
        v.state.position,
    );
  view.focus();
}
async function team(panel, id) {
  const path = spacePath(id);
  const [{ members }, { invitations }] = await Promise.all([
    api(path + "/members"),
    api(path + "/outbox"),
  ]);
  add(panel, "h2", "Equipo");
  button(panel, "Invitar", () =>
    form(
      "Invitar al espacio",
      [
        ["recipient", "Identificador de la cuenta"],
        [
          "role",
          "Permisos",
          "member",
          [
            ["member", "Miembro"],
            ["editor", "Editor"],
          ],
        ],
      ],
      async (data) => {
        await api(path + "/invites", data);
        await openSpace(id, "Equipo");
      },
      "Enviar invitación",
    ),
  );
  for (const m of members) {
    const actions = row(panel, m.user_id, roles[m.role]);
    button(actions, "Rol editorial", () =>
      form(
        "Permisos de portafolio",
        [
          ["label", "Nombre del rol", "Colaborador"],
          [
            "permission",
            "Alcance",
            "review",
            [
              ["review", "Leer borradores"],
              ["edit", "Editar borradores"],
              ["remove", "Eliminar permiso"],
            ],
          ],
        ],
        async (data) => {
          await api(path + "/portfolio/role", { ...data, member: m.user_id });
          el("notice").textContent = "Permiso editorial actualizado.";
        },
      ),
    );
    button(actions, "Retirar acceso", () =>
      form(
        "¿Retirar acceso a " + m.user_id + "?",
        [],
        async () => {
          await api(path + "/members/" + m.user_id + "/remove", {});
          await openSpace(id, "Equipo");
        },
        "Confirmar baja",
      ),
    );
  }
  for (const i of invitations)
    button(
      row(panel, i.recipient, "Pendiente · " + roles[i.role]),
      "Cancelar invitación",
      async () => {
        await api(path + "/invites/" + i.id + "/cancel", {});
        await openSpace(id, "Equipo");
      },
    );
}
dashboard().catch((error) => {
  el("notice").textContent = error.message;
});
