export async function limitAuth(ctx, now = Date.now()) {
  const { route, user, req } = ctx;
  if (req.method !== "POST") return;
  const scope = ["login", "register"].includes(route)
    ? "auth"
    : route.split("/")[0];
  if (
    ![
      "auth",
      "organizations",
      "ecosystems",
      "admin",
      "arena",
      "events",
    ].includes(scope)
  )
    return;
  const source = req.headers.get("CF-Connecting-IP");
  if (user && scope !== "auth") {
    const account = await consume(ctx, scope + ":account", user.id, now);
    if (account) return account;
    if (source)
      return consume(ctx, scope + ":origin", user.id + "|" + source, now, 24);
    return;
  }
  if (source) return consume(ctx, scope, source, now);
}

export async function consume(
  { db, hash, json },
  scope,
  subject,
  now,
  max = 30,
) {
  const expires = now - (now % 60000) + 60000;
  const key = await hash([scope, expires, subject].join("|"));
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
      ON CONFLICT(bucket) DO UPDATE SET attempts=attempts+1 WHERE attempts<?
    `,
      )
      .bind(key, expires, max),
  ]);
  if (!write.meta.changes) {
    return json({ error: "Demasiados intentos. Espera un momento." }, 429, {
      "Retry-After": String(Math.ceil((expires - now) / 1000)),
    });
  }
}

// Keep device polling and ballots on separate budgets at shared venues.
export async function limitJudge(ctx, assignment, voting, now = Date.now()) {
  const source = ctx.req.headers.get("CF-Connecting-IP");
  if (!source) return;
  if (!assignment) return consume(ctx, "judge:invalid", source, now);
  const scope = voting ? "judge:vote" : "judge:read";
  const blocked = await consume(ctx, scope, assignment, now);
  if (blocked) return blocked;
  return consume(
    ctx,
    scope + ":origin",
    assignment + "|" + source,
    now,
    voting ? 12 : 30,
  );
}
