import assert from "node:assert/strict";
const origin = "http://127.0.0.1:" + Number(process.argv[2]);
async function call(route, status, data, cookie = "") {
  const res = await fetch(origin + "/api/" + route, {
    method: data ? "POST" : "GET",
    headers: { origin, cookie, "Content-Type": "application/json" },
    body: JSON.stringify(data),
    redirect: "error",
  });
  assert.equal(res.status, status, route + " " + res.status);
  return res;
}
const account = {
  name: "Crew",
  email: "crew@example.invalid",
  password: crypto.randomUUID(),
};
const registration = await call("register", 200, account);
const header = registration.headers.get("set-cookie");
assert.match(header, /HttpOnly; Secure; SameSite=Strict/);
const cookie = header.split(";")[0];
const space = await (
  await call("ecosystems", 201, { name: "Taller" }, cookie)
).json();
assert.equal(space.visibility, "private");
const route = "ecosystems/" + space.id;
await call(route, 404);
await call(route + "/nodes", 201, { title: "Historia" }, cookie);
await call("logout", 200, {}, cookie);
await call(route, 404, undefined, cookie);
const login = await call("login", 200, account);
const next = login.headers.get("set-cookie").split(";")[0];
const detail = await (await call(route, 200, undefined, next)).json();
assert.equal(detail.nodes[0].title, "Historia");
console.log(
  "D1 local: registro, privacidad, módulo, cierre, revocación y reingreso correctos",
);
const second = await call("register", 200, {
  ...account,
  email: "guest@example.invalid",
});
const guest = second.headers.get("set-cookie").split(";")[0];
const { user } = await (await call("me", 200, undefined, guest)).json();
const invite = route + "/invites";
const recipient = user.id;
await call(
  invite,
  404,
  {
    recipient: (await (await call("me", 200, undefined, next)).json()).user.id,
  },
  guest,
);
await call(invite, 400, { recipient, role: "owner" }, next);
const first = await (await call(invite, 201, { recipient }, next)).json();
await call(invite + "/" + first.id + "/cancel", 200, {}, next);
await call(invite + "/" + first.id + "/accept", 404, {}, guest);
const declined = await (await call(invite, 201, { recipient }, next)).json();
const pending = invite + "/" + declined.id;
await call(pending + "/decline", 404, {}, next);
await call(pending + "/decline", 200, {}, guest);
await call(pending + "/accept", 404, {}, guest);
const issued = await (
  await call(invite, 201, { recipient, role: "editor" }, next)
).json();
const accept = invite + "/" + issued.id + "/accept";
await call(accept, 404, {}, next);
const inbox = async (who) =>
  (await (await call("ecosystems/invitations", 200, undefined, who)).json())
    .invitations;
assert.deepEqual(
  (await inbox(guest)).map((i) => i.id),
  [issued.id],
);
assert.deepEqual(await inbox(next), []);
const attempts = await Promise.all(
  [1, 2].map(() =>
    fetch(origin + "/api/" + accept, {
      method: "POST",
      headers: { origin, cookie: guest },
      body: "{}",
    }),
  ),
);
assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 404]);
assert.deepEqual(await inbox(guest), []);
await call(accept, 404, {}, guest);
await call(route + "/nodes", 201, { title: "Prueba" }, guest);
await call(route + "/members", 404, undefined, guest);
assert.deepEqual(
  (await (await call(route + "/members", 200, undefined, next)).json()).members,
  [{ user_id: recipient, role: "editor" }],
);
await call(route + "/members/" + recipient + "/remove", 200, {}, next);
await call(route, 404, undefined, guest);
await call(route + "/nodes", 404, { title: "Prueba" }, guest);
console.log(
  "D1 local: invitación, cancelación, aceptación única y baja correctas",
);
const event = { organization: "Taller", title: "Sesión" };
await call("events", 403, event, next);
const application = await (
  await call("organizations", 201, { name: event.organization }, next)
).json();
await call(
  "organizations/review",
  404,
  { id: application.id, decision: "approved", contacted: true },
  next,
);
await call("events", 403, event, next);
assert.deepEqual(
  (await (await call("organizations", 200, undefined, guest)).json()).queue,
  [],
);
console.log("D1 local: creación automática y autoaprobación bloqueadas");
const original = detail.nodes[0];
const nodeRoute = route + "/nodes/" + original.id;
const edit = { revision: 1, title: "Memoria", parent_id: null, position: 1 };
await call(nodeRoute + "/edit", 409, { ...edit, parent_id: original.id }, next);
await call(nodeRoute + "/edit", 200, edit, next);
await call(nodeRoute + "/archive", 200, { revision: 2 }, next);
assert.equal(
  (await (await call(route + "/archive", 200, undefined, next)).json()).nodes
    .length,
  1,
);
await call(nodeRoute + "/restore", 200, { revision: 3 }, next);
assert.equal(
  (await (await call(nodeRoute + "/history", 200, undefined, next)).json())
    .versions.length,
  3,
);
console.log(
  "D1 local: edición, ciclos, archivo, restauración e historial correctos",
);
const replacement = (await call("login", 200, account, next)).headers
  .get("set-cookie")
  .split(";")[0];
await call(route, 404, undefined, next);
await call(route, 200, undefined, replacement);
const race = { ...account, email: "parallel@example.invalid" };
const registrations = await Promise.all(
  [1, 2].map(() =>
    fetch(origin + "/api/register", {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify(race),
    }),
  ),
);
assert.deepEqual(registrations.map((r) => r.status).sort(), [200, 400]);
const start = performance.now();
for (let i = 0; i < 5; i++)
  await Promise.all(
    Array.from({ length: 6 }, () => call(route, 200, undefined, replacement)),
  );
console.log(
  "D1 local: rotación, registro concurrente y 30 lecturas en " +
    Math.round(performance.now() - start) +
    " ms",
);
const creator = (
  await call("register", 200, { ...account, email: "artist@example.invalid" })
).headers
  .get("set-cookie")
  .split(";")[0];
const createSpace = async (visibility) =>
  (
    await (
      await call("ecosystems", 201, { name: "Portfolio", visibility }, creator)
    ).json()
  ).id;
const publicSpace = "ecosystems/" + (await createSpace("public"));
const art = publicSpace + "/portfolio";
const data = {
  theme: { color: "#112233", font: "mono", spacing: 24, layout: "list" },
  blocks: [{ type: "text", title: "Notas", content: "Borrador" }],
};
await call(art + "/save", 201, { revision: 0, document: data }, creator);
await call(art + "/public", 404);
await call(art, 404, undefined, guest);
await call(art + "/publish", 400, { revision: 1 }, creator);
await call(art + "/publish", 200, { revision: 1, confirm: true }, creator);
const invitation = await (
  await call(publicSpace + "/invites", 201, { recipient }, creator)
).json();
await call(
  publicSpace + "/invites/" + invitation.id + "/accept",
  200,
  {},
  guest,
);
await call(
  art + "/role",
  200,
  { member: recipient, label: "Cronista", permission: "review" },
  creator,
);
await call(art, 200, undefined, guest);
await call(art + "/save", 409, { revision: 1, document: data }, guest);
await call(
  art + "/role",
  200,
  { member: recipient, label: "Cronista", permission: "edit" },
  creator,
);
data.blocks[0].content = "Solo en privado";
const changes = await Promise.all(
  [creator, guest].map((cookie) =>
    fetch(origin + "/api/" + art + "/save", {
      method: "POST",
      headers: { origin, cookie },
      body: JSON.stringify({ revision: 1, document: data }),
    }),
  ),
);
assert.deepEqual(changes.map((r) => r.status).sort(), [201, 409]);
await call(art + "/publish", 404, { revision: 2, confirm: true }, guest);
assert.equal((await (await call(art + "/public", 200)).json()).revision, 1);
assert.equal(
  (await (await call(art + "/1", 200, undefined, creator)).json()).document
    .blocks[0].content,
  "Borrador",
);
await call(publicSpace + "/members/" + recipient + "/remove", 200, {}, creator);
await call(art, 404, undefined, guest);
await call(art + "/2", 404, undefined, guest);
await call(art + "/save", 409, { revision: 2, document: data }, guest);
const again = await (
  await call(publicSpace + "/invites", 201, { recipient }, creator)
).json();
await call(publicSpace + "/invites/" + again.id + "/accept", 200, {}, guest);
await call(art, 404, undefined, guest);
await call(art + "/2", 404, undefined, guest);
await call(art + "/withdraw", 200, {}, creator);
await call(art + "/public", 404);
const privateArt =
  "ecosystems/" + (await createSpace("private")) + "/portfolio";
await call(privateArt + "/save", 201, { revision: 0, document: data }, creator);
await call(
  privateArt + "/publish",
  404,
  { revision: 1, confirm: true },
  creator,
);
console.log(
  "D1 local: borradores, permisos, versiones concurrentes, publicación y retirada verificadas",
);
