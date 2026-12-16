import { el, add, api, form, button, run } from "../studio/dom.js";
const params = new URLSearchParams(location.search);
const id = params.get("space");
const live = params.has("live");
const path = "ecosystems/" + id + "/portfolio";
const canvas = el("canvas");
const types = {
  profile: "Perfil",
  section: "Sección",
  text: "Texto",
  image: "Imagen",
  gallery: "Galería",
  link: "Enlace",
};
const fonts = { sans: "system-ui", serif: "Georgia, serif", mono: "monospace" };
const keys = ["color", "font", "layout", "spacing"];
let state,
  doc,
  dirty = false,
  preview = live;
const notice = (message) => (el("notice").textContent = message);
const writable = () => !live && state.permission !== "review";

function safeUrl(value) {
  if (!/^https:\/\//i.test(value) || /[\s\\]/.test(value))
    throw Error("Utiliza una dirección HTTPS sin espacios");
  const url = new URL(value);
  if (url.username || url.password) throw Error("No incluyas credenciales");
  return url.href;
}
function image(parent, item) {
  const url = safeUrl(item.url);
  const source = new URL(url).hostname;
  const control = button(parent, "Cargar imagen externa · " + source, () => {
    const img = new Image();
    img.alt = item.alt;
    img.referrerPolicy = "no-referrer";
    img.loading = "lazy";
    img.onerror = () => control.replaceWith("No se pudo cargar la imagen");
    img.src = url;
    control.replaceWith(img);
  });
  add(parent, "p", item.alt);
}
function content(parent, b) {
  add(parent, "small", types[b.type]);
  add(parent, "h2", b.title);
  if (b.type === "image") image(parent, b.content);
  else if (b.type === "gallery")
    b.content.forEach((item) => image(parent, item));
  else if (b.type === "link") {
    const url = safeUrl(b.content);
    const link = add(parent, "a", url);
    link.href = url;
    link.rel = "noreferrer noopener";
  } else add(parent, "p", b.content);
}
function controls(parent, b, i) {
  const bar = add(parent, "div", "", "bar");
  button(bar, "Editar", () => edit(b.type, i));
  if (i > 0)
    button(bar, "Subir", () => {
      doc.blocks.splice(i - 1, 0, doc.blocks.splice(i, 1)[0]);
      touch();
    });
  button(bar, "Duplicar", () => {
    if (room()) {
      doc.blocks.splice(i + 1, 0, structuredClone(b));
      touch();
    }
  });
  button(bar, "Quitar", () =>
    form(
      "¿Quitar este bloque?",
      [],
      () => {
        doc.blocks.splice(i, 1);
        touch();
      },
      "Quitar",
    ),
  );
}
function room() {
  if (doc.blocks.length < 24) return true;
  notice("Límite de 24 bloques por documento.");
  return false;
}
function foreground(hex) {
  const [r, g, b] = hex
    .slice(1)
    .match(/../g)
    .map((s) => parseInt(s, 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return r * 0.2126 + g * 0.7152 + b * 0.0722 > 0.179 ? "#000" : "#fff";
}
function render() {
  const { color, font, layout, spacing } = doc.theme;
  canvas.replaceChildren();
  canvas.dataset.layout = layout;
  Object.assign(canvas.style, {
    backgroundColor: color,
    color: foreground(color),
    fontFamily: fonts[font],
    gap: spacing + "px",
  });
  if (!doc.blocks.length) add(canvas, "p", "Añade un bloque para comenzar.");
  doc.blocks.forEach((b, i) => {
    const part = add(canvas, "article");
    part.dataset.kind = b.type;
    content(part, b);
    if (!preview && writable()) controls(part, b, i);
  });
  if (!live) {
    el("version").textContent =
      "Borrador v" +
      state.latest +
      (dirty ? " · Sin guardar" : "") +
      " / " +
      (state.published ? "Publicada v" + state.published : "Sin publicar");
    el("history").hidden = !state.latest || !writable();
    el("publish").hidden =
      dirty || !state.latest || state.published === state.latest;
    el("withdraw").hidden = el("link").hidden = !state.published;
  }
}
function touch() {
  dirty = true;
  notice("Cambios locales. Guarda una versión para conservarlos.");
  render();
}
function media(type) {
  return type === "image" || type === "gallery";
}
function encode(type, value) {
  if (!media(type)) return value;
  return [value]
    .flat()
    .map((item) => item.url + " | " + item.alt)
    .join("\n");
}
function decode(type, value) {
  if (type === "link") return safeUrl(value.trim());
  if (!media(type)) return value;
  const items = value
    .trim()
    .split("\n")
    .map((line) => {
      const [url, ...rest] = line.split("|");
      const alt = rest.join("|").trim();
      if (!alt || alt.length > 160)
        throw Error("Describe cada imagen en 1 a 160 caracteres");
      return { url: safeUrl(url.trim()), alt };
    });
  if (items.length > (type === "image" ? 1 : 6))
    throw Error("Demasiadas imágenes");
  return type === "image" ? items[0] : items;
}
function edit(type, index) {
  const existing = doc.blocks[index];
  if (!existing && !room()) return;
  const label = media(type)
    ? "Una imagen por línea · URL HTTPS | texto alternativo"
    : type === "link"
      ? "URL HTTPS"
      : "Contenido";
  form(
    types[type],
    [
      ["title", "Título", existing?.title || ""],
      ["content", label, existing ? encode(type, existing.content) : ""],
    ],
    (data) => {
      if (!data.title.trim() || !data.content.trim())
        throw Error("Completa ambos campos");
      const next = {
        type,
        title: data.title,
        content: decode(type, data.content),
      };
      doc.blocks[index] = next;
      touch();
    },
    "Aplicar",
  );
}
function applyTheme() {
  for (const key of keys) el(key).value = doc.theme[key];
}
async function save() {
  const snapshot = JSON.stringify(doc);
  const result = await api(path + "/save", {
    revision: state.latest,
    document: doc,
  });
  state.latest = result.revision;
  dirty = JSON.stringify(doc) !== snapshot;
  notice(
    dirty
      ? "Hay cambios posteriores sin guardar."
      : "Versión privada guardada.",
  );
  render();
}
function exportCopy() {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(doc, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "portafolio.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function publishing() {
  el("owner").hidden =
    state.permission !== "owner" || state.visibility !== "public";
  el("link").href = "?space=" + id + "&live";
  el("publish").onclick = () =>
    form(
      "¿Publicar esta versión para todo el mundo?",
      [],
      async () => {
        if (dirty) throw Error("Guarda primero los cambios");
        const result = await api(path + "/publish", {
          revision: state.latest,
          confirm: true,
        });
        state.published = result.published;
        notice("Versión publicada en este espacio.");
        render();
      },
      "Confirmar publicación",
    );
  el("withdraw").onclick = run(async () => {
    await api(path + "/withdraw", {});
    state.published = null;
    notice("Publicación retirada.");
    render();
  });
}
async function importTemplate() {
  if (dirty) throw Error("Guarda tus cambios antes de importar.");
  const file = el("file").files[0];
  if (!file || file.size > 131072)
    throw Error("Elige un archivo JSON de hasta 128 KiB.");
  let template;
  try {
    template = JSON.parse(await file.text());
  } catch {
    throw Error("No se pudo leer el JSON.");
  }
  await api(path + "/validate", { document: template });
  const part = el("part").value;
  if (part === "theme") template.blocks = doc.blocks;
  if (part === "blocks")
    template = { theme: doc.theme, blocks: doc.blocks.concat(template.blocks) };
  await api(path + "/validate", { document: template });
  if (dirty) throw Error("Conservamos tus cambios. Guarda antes de importar.");
  doc = template;
  applyTheme();
  touch();
}
function editing() {
  el("load").onclick = run(importTemplate);
  for (const [value, label] of Object.entries(types))
    add(el("kind"), "option", label).value = value;
  el("insert").onclick = () => edit(el("kind").value, doc.blocks.length);
  el("store").onclick = run(save);
  for (const key of keys)
    el(key).oninput = () => {
      doc.theme[key] =
        key === "spacing" ? Number(el(key).value) : el(key).value;
      touch();
    };
  el("recover").onclick = run(() => recover(false));
  el("reuse").onclick = run(() => recover(true));
  window.onbeforeunload = (e) => {
    if (dirty) e.preventDefault();
  };
}
function tools() {
  document.querySelector("aside").hidden = false;
  el("controls").hidden = false;
  el("edit").hidden = !writable();
  el("export").onclick = exportCopy;
  el("mobile").onclick = () => canvas.classList.add("compact");
  el("desktop").onclick = () => canvas.classList.remove("compact");
  el("preview").onclick = () => {
    preview = !preview;
    document.querySelector("aside").hidden = preview;
    el("preview").textContent = preview ? "Volver a edición" : "Vista previa";
    render();
  };
  if (writable()) {
    editing();
    publishing();
    applyTheme();
  } else {
    el("recover").hidden = true;
    el("preview").hidden = true;
    el("history").removeAttribute("open");
  }
}
async function load() {
  if (!/^[a-f0-9-]{36}$/.test(id))
    throw Error("Selecciona un espacio desde el estudio.");
  state = await api(live ? path + "/public" : path);
  doc = state.document || {
    theme: { color: "#171717", spacing: 24, font: "sans", layout: "list" },
    blocks: [],
  };
  if (live) notice("Versión publicada · " + state.revision);
  else {
    tools();
    notice(
      "Solo las personas autorizadas pueden leer borradores. Las imágenes externas se cargan bajo petición.",
    );
  }
  render();
}
load().catch((e) => notice(e.message));
async function recover(themeOnly) {
  if (dirty) throw Error("Guarda los cambios antes de recuperar otra versión.");
  const revision = Number(el("old").value);
  if (!Number.isInteger(revision) || revision < 1)
    throw Error("Versión inválida");
  const old = await api(path + "/" + revision);
  if (dirty) return;
  if (themeOnly) doc.theme = old.document.theme;
  else doc = old.document;
  applyTheme();
  touch();
}
