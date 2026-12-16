import { readObject } from "./input.js";
import { encodePassword, verifyPassword } from "./credentials.js";
import { consume } from "./limits.js";

const cookie = "; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=";
const invalid = (json) => json({ error: "Credenciales incorrectas" }, 401);
const unavailable = (json) =>
  json(
    {
      error:
        "No se pudo crear la cuenta. Revisa los datos o intenta iniciar sesión.",
    },
    400,
  );

async function issue({ db, hash, token, json, digest }, id) {
  const t = token(),
    now = Date.now();
  await db.batch([
    db
      .prepare(
        "DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions WHERE expires_at<=? LIMIT 64)",
      )
      .bind(now),
    db.prepare("DELETE FROM sessions WHERE token_hash=?").bind(digest),
    db
      .prepare(
        "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
      )
      .bind(await hash(t), id, now + 86400000),
  ]);
  return json({ ok: true }, 200, {
    "Set-Cookie": "neos_session=" + t + cookie + "86400",
  });
}

async function login(ctx, email, p) {
  const { db, json } = ctx;
  const limited = await consume(ctx, "login:account", email, Date.now(), 12);
  if (limited) return limited;
  const user = await db
    .prepare("SELECT id,password_hash FROM users WHERE email=?")
    .bind(email)
    .first();
  const check = await verifyPassword(p, user?.password_hash);
  if (!user || !check.ok) return invalid(json);
  if (check.upgrade) {
    const saved = await db
      .prepare(
        "UPDATE users SET password_hash=? WHERE id=? AND password_hash=?",
      )
      .bind(check.upgrade, user.id, user.password_hash)
      .run();
    if (!saved.meta.changes) return invalid(json);
  }
  return issue(ctx, user.id);
}

async function register(ctx, email, p, name) {
  const { db, json } = ctx;
  const exists = await db
    .prepare("SELECT id FROM users WHERE email=?")
    .bind(email)
    .first();
  if (!name || exists) return unavailable(json);
  const id = crypto.randomUUID();
  const created = await db
    .prepare(
      "INSERT INTO users(id,email,password_hash,display_name) VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING",
    )
    .bind(id, email, await encodePassword(p), name)
    .run();
  if (!created.meta.changes) return unavailable(json);
  return issue(ctx, id);
}

async function authenticate(ctx) {
  const { req, clean, json, route } = ctx;
  const b = await readObject(req),
    email = clean(b.email, 254).toLowerCase(),
    p = b.password;
  if (
    typeof b.email !== "string" ||
    b.email.trim().length > 254 ||
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)
  )
    return json({ error: "Introduce un correo electrónico válido" }, 400);
  if (typeof p !== "string" || p.length < 8 || p.length > 128)
    return json(
      { error: "La contraseña debe tener entre 8 y 128 caracteres" },
      400,
    );
  return route === "login"
    ? login(ctx, email, p)
    : register(ctx, email, p, clean(b.name, 80));
}

export async function auth(ctx) {
  const { db, route, req, user, digest, json } = ctx;
  if (route === "me" && req.method === "GET") return json({ user });
  if (req.method !== "POST") return;
  if (["register", "login"].includes(route)) return authenticate(ctx);
  if (route === "logout") {
    if (!user) return json({ error: "Inicia sesión" }, 401);
    await db
      .prepare("DELETE FROM sessions WHERE token_hash=?")
      .bind(digest)
      .run();
    return json({ ok: true }, 200, {
      "Set-Cookie": "neos_session=" + cookie + "0",
    });
  }
}
