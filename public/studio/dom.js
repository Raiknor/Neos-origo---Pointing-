export const el = (id) => document.getElementById(id);
export function add(parent, tag, text = "", className = "") {
  const item = document.createElement(tag);
  item.textContent = text;
  item.className = className;
  parent.append(item);
  return item;
}
export function run(fn) {
  return async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await fn();
    } catch (error) {
      el("notice").textContent = error.message;
    } finally {
      button.disabled = false;
    }
  };
}
export function button(parent, label, fn, active = false) {
  const item = add(parent, "button", label, "secondary");
  item.onclick = run(fn);
  if (active) item.setAttribute("aria-current", "true");
  return item;
}
export function row(parent, title, info, depth = 0) {
  const item = add(parent, "div", "", "row");
  const head = add(item, "div");
  head.style.paddingInlineStart = Math.min(depth, 6) * 14 + "px";
  add(head, "small", info);
  add(head, "h3", (depth ? "— " : "") + title);
  return add(item, "div", "", "bar");
}
export async function api(path, data) {
  const response = await fetch(
    "/api/" + path,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  const value = await response.json();
  if (!response.ok)
    throw Error(value.error || "No se pudo completar la operación");
  return value;
}
function field([key, title, value = "", options]) {
  const label = add(el("fields"), "label", title);
  const input = add(
    label,
    options
      ? "select"
      : ["description", "content"].includes(key)
        ? "textarea"
        : "input",
  );
  if (options)
    for (const [id, text] of options) add(input, "option", text).value = id;
  input.name = key;
  input.required = !["description", "parent_id"].includes(key);
  input.maxLength =
    key === "content" ? 7000 : key === "description" ? 1000 : 100;
  if (key === "position")
    Object.assign(input, { type: "number", min: 0, max: 100000 });
  input.value = value;
}
export function form(title, fields, save, action = "Guardar") {
  const dialog = document.querySelector("dialog");
  const node = dialog.querySelector("form");
  el("dialogTitle").textContent = title;
  el("fields").replaceChildren();
  el("error").textContent = "";
  el("save").textContent = action;
  el("cancel").onclick = () => dialog.close();
  fields.forEach(field);
  node.onsubmit = async (event) => {
    event.preventDefault();
    if (el("save").disabled) return;
    el("save").disabled = true;
    try {
      await save(Object.fromEntries(new FormData(node)));
      dialog.close();
    } catch (error) {
      el("error").textContent = error.message;
    } finally {
      el("save").disabled = false;
    }
  };
  dialog.showModal();
}
