// PBKDF2 Web Crypto on Workers currently caps the iteration count at 100000.
const prefix = "pbkdf2-sha256:100000:";
const encoder = new TextEncoder();
/** @param {string} password @param {string} salt */
async function derive(password, salt) {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 100000,
      salt: encoder.encode(salt),
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
/** @param {string} password */
export async function encodePassword(password) {
  const salt = crypto.randomUUID() + crypto.randomUUID();
  return prefix + salt + ":" + (await derive(password, salt));
}
/** @param {string} password @param {string | undefined} stored */
export async function verifyPassword(password, stored) {
  const old = stored?.startsWith(prefix) === false;
  const fields = (stored?.replace(/^pbkdf2-sha256:100000:/, "") ?? "").split(
    ":",
  );
  const [salt, expected] = fields;
  const actual = await derive(password, salt || "unavailable");
  if (fields.length !== 2 || !/^[a-f0-9]{64}$/.test(expected))
    return { ok: false };
  let difference = 0;
  for (let i = 0; i < 64; i++)
    difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  if (difference !== 0) return { ok: false };
  return { ok: true, upgrade: old ? prefix + stored : undefined };
}
