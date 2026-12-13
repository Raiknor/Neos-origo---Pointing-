// Trust only the edge-provided address, never client-supplied forwarding lists.
export async function limitAuth(
  { db, req, route, hash, json },
  now = Date.now(),
) {
  if (req.method !== "POST" || !["login", "register"].includes(route)) return;
  const source = req.headers.get("CF-Connecting-IP");
  if (!source) return;
  const window = 60000;
  const expires = now - (now % window) + window;
  const key = await hash(expires + "|" + source);
  const [, write] = await db.batch([
    db
      .prepare(
        "DELETE FROM auth_limits WHERE bucket IN (SELECT bucket FROM auth_limits WHERE expires<=? LIMIT 32)",
      )
      .bind(now),
    db
      .prepare(
        `
      INSERT INTO auth_limits(bucket,expires,attempts) VALUES(?,?,1)
      ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<30
    `,
      )
      .bind(key, expires),
  ]);
  if (!write.meta.changes) {
    return json({ error: "Demasiados intentos. Espera un momento." }, 429, {
      "Retry-After": String(Math.ceil((expires - now) / 1000)),
    });
  }
}
