/** @param {unknown} value @param {number} max */
const text = (value, max) =>
  typeof value === "string" && value.trim().length > 0 && value.length <= max;
/** @param {unknown} value */
function url(value) {
  if (
    typeof value !== "string" ||
    value.length > 1024 ||
    !/^https:\/\//i.test(value)
  )
    return false;
  try {
    const parsed = new URL(value);
    return !parsed.username && !parsed.password && !/[\s\\]/.test(value);
  } catch {
    return false;
  }
}
/** @param {unknown} obj @param {string[]} keys @returns {obj is Record<string,unknown>} */
function exact(obj, keys) {
  return (
    !!obj &&
    typeof obj === "object" &&
    !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length &&
    keys.every((k) => Object.hasOwn(obj, k))
  );
}
/** @param {unknown} value */
function image(value) {
  return exact(value, ["url", "alt"]) && url(value.url) && text(value.alt, 160);
}
/** @param {unknown} value */
function block(value) {
  if (!exact(value, ["type", "title", "content"]) || !text(value.title, 100))
    return false;
  const data = value.content;
  switch (value.type) {
    case "text":
    case "section":
    case "profile":
      return text(data, 3000);
    case "link":
      return url(data);
    case "image":
      return image(data);
    case "gallery":
      return (
        Array.isArray(data) &&
        data.length >= 1 &&
        data.length <= 6 &&
        data.every(image)
      );
    default:
      return false;
  }
}
/** @param {unknown} value */
function theme(value) {
  if (!exact(value, ["color", "font", "spacing", "layout"])) return false;
  return (
    typeof value.color === "string" &&
    /^#[0-9a-f]{6}$/i.test(value.color) &&
    (value.font === "sans" ||
      value.font === "serif" ||
      value.font === "mono") &&
    (value.layout === "grid" || value.layout === "list") &&
    (value.spacing === 12 || value.spacing === 24 || value.spacing === 36)
  );
}
/** @param {unknown} value */
export function validPortfolio(value) {
  if (!exact(value, ["theme", "blocks"]) || !theme(value.theme)) return false;
  return (
    Array.isArray(value.blocks) &&
    value.blocks.length > 0 &&
    value.blocks.length <= 24 &&
    value.blocks.every(block)
  );
}
