/** @param {Request} req @returns {Promise<Record<string,unknown>|null>} */
export async function body(req) {
  const length = Number(req.headers.get("Content-Length") || 0);
  if (length > 16384) return null;
  const reader = req.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0,
    raw = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 16384) {
        await reader.cancel();
        return null;
      }
      raw += decoder.decode(value, { stream: true });
    }
    raw += decoder.decode();
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export class InvalidInput extends Error {}
/** @param {Request} req @returns {Promise<Record<string,unknown>|null>} */
export async function readObject(req) {
  const value = await body(req);
  if (!value) throw new InvalidInput();
  return value;
}

/** @param {Request} req @param {string} origin
 * @param {{APP_ENV?:string, PREVIEW_ORIGIN?:string}} env */
export function checkOrigin(req, origin, env = {}) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return true;
  const source = req.headers.get("Origin");
  if (source === origin) return true;
  if (env.APP_ENV !== "development" || !source || source !== env.PREVIEW_ORIGIN)
    return false;
  if (!URL.canParse(source)) return false;
  const url = new URL(source);
  return (
    url?.protocol === "https:" && url.origin === source && !source.includes("*")
  );
}
