import assert from "node:assert/strict";
import { chromium } from "playwright";
import { existsSync } from "node:fs";
const base = "http://127.0.0.1:" + Number(process.argv[2]);
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    (existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
});
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
page.setDefaultTimeout(12000);
await page.addInitScript({ path: "node_modules/axe-core/axe.min.js" });
const errors = [];
page.on("pageerror", (err) => errors.push(err.message));
const click = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
const wait = (text) => page.getByText(text, { exact: true }).first().waitFor();
const field = (name) => page.getByLabel(name, { exact: true });
async function scan(name) {
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      })
    ).violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
  );
  assert.deepEqual(violations, [], name + " " + JSON.stringify(violations));
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  if (process.env.EVIDENCE)
    await page.screenshot({
      path: process.env.EVIDENCE + "/" + name + ".png",
      fullPage: true,
    });
  console.log(name + " · axe 0, sin desbordamiento");
}
async function register(p) {
  await p.goto(base + "/studio/");
  const res = await p.request.post(base + "/api/register", {
    headers: { Origin: base },
    data: {
      name: "Prueba",
      email: crypto.randomUUID() + "@example.invalid",
      password: crypto.randomUUID(),
    },
  });
  assert.equal(res.status(), 200);
  await p.reload();
}
async function module(title, parent) {
  await click("＋ Añadir módulo");
  await field("Título").fill(title);
  if (title === "Próximas sesiones") await field("Posición").fill("1");
  if (parent)
    await page
      .getByRole("combobox", { name: "Dentro de" })
      .selectOption({ label: parent });
  await click("Guardar");
  await wait((parent ? "— " : "") + title);
}
try {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(base + "/inicio/");
  assert.equal(await page.locator("main section a").count(), 9);
  await scan("inicio");
  await page.getByText("Ver eventos públicos").click();
  await page.locator("#ranking").waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(base + "/studio/");
  await wait("Vista de ejemplo");
  await scan("demo");
  await register(page);
  await click("＋ Nuevo espacio");
  await page.keyboard.press("Escape");
  await page.locator("dialog").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "＋ Nuevo espacio" }).press("Enter");
  await field("Nombre").fill("Rimas del Sur");
  await field("Descripción").fill("Taller de escritura y freestyle · San José");
  await scan("dialogo");
  await click("Crear espacio");
  await module("Bitácora");
  await module("Taller de escritura", "Bitácora");
  await module("Próximas sesiones");
  await scan("escritorio");
  await page.setViewportSize({ width: 375, height: 812 });
  await scan("movil");
  await page
    .locator(".row")
    .filter({ hasText: "Bitácora" })
    .getByRole("button", { name: "Editar" })
    .click();
  await field("Título").fill("Memoria del crew");
  await click("Guardar");
  await wait("Memoria del crew");
  await click("Historial");
  await wait("Bitácora");
  await click("Volver a módulos");
  await page
    .locator(".row")
    .filter({ hasText: "Taller de escritura" })
    .getByRole("button", { name: "Archivar" })
    .click();
  await page.getByText("— Taller de escritura").waitFor({ state: "detached" });
  await click("Archivo");
  await click("Restaurar");
  await wait("El archivo está vacío.");
  await click("Ajustes");
  await click("Editar identidad");
  await page.getByRole("combobox", { name: "Tema" }).selectOption("ocean");
  await click("Guardar");
  await page.locator("html[data-theme=ocean]").waitFor();
  await click("Vista previa");
  await wait("— Taller de escritura");
  await scan("vista");
  const guest = await browser.newPage();
  guest.setDefaultTimeout(12000);
  await register(guest);
  const id = (await (await guest.request.get(base + "/api/me")).json()).user.id;
  await click("Equipo");
  await click("Invitar");
  await field("Identificador de la cuenta").fill(id);
  await click("Enviar invitación");
  await wait("Cancelar invitación");
  await guest.reload();
  await guest.getByRole("button", { name: "Aceptar" }).click();
  await guest.getByText("Memoria del crew", { exact: true }).waitFor();
  assert.equal(await guest.getByText("Editar", { exact: true }).count(), 0);
  const [{ id: space }] = (
    await (await guest.request.get(base + "/api/ecosystems")).json()
  ).ecosystems;
  const forbidden = await guest.request.post(
    base + "/api/ecosystems/" + space + "/settings",
    {
      headers: { Origin: base },
      data: { name: "Forbidden", description: "", theme: "forest" },
    },
  );
  assert.equal(forbidden.status(), 404);
  await click("Equipo");
  await click("Retirar acceso");
  await click("Confirmar baja");
  await page
    .getByRole("button", { name: "Retirar acceso" })
    .waitFor({ state: "detached" });
  await guest.reload();
  await guest.getByText("Crea tu primer espacio", { exact: false }).waitFor();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.getByRole("link", { name: "Portafolio" }).click();
  await click("Añadir bloque");
  await field("Título").fill("Rimas del Sur");
  await field("Contenido").fill("Freestyle independiente · San José");
  await click("Aplicar");
  await page.locator("#kind").selectOption("section");
  await click("Añadir bloque");
  await field("Título").fill("La libreta");
  await field("Contenido").fill(
    "Versos escritos entre parques, buses y plazas.",
  );
  await click("Aplicar");
  await page.getByText("Diseño", { exact: true }).click();
  await page.locator("#color").fill("#702236");
  await page.locator("#font").selectOption("serif");
  await click("Guardar borrador");
  await wait("Versión privada guardada.");
  assert.equal(await page.locator("#publish").isVisible(), false);
  await scan("portafolio");
  await click("Vista previa");
  await page.setViewportSize({ width: 375, height: 812 });
  await click("Ancho móvil");
  await scan("portafolio-movil");
  await click("Volver a edición");
  const downloaded = page.waitForEvent("download");
  await click("Exportar JSON");
  const download = await downloaded;
  assert.equal(download.suggestedFilename(), "portafolio.json");
  await page.getByText("Reutilizar una plantilla").click();
  await page.setInputFiles("#file", {
    name: "error.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"blocks":[]}'),
  });
  await click("Aplicar plantilla");
  await wait("Plantilla inválida");
  await page.setInputFiles("#file", await download.path());
  await click("Aplicar plantilla");
  await wait("Cambios locales. Guarda una versión para conservarlos.");
  await download.delete();
  await page.goto(base + "/lab/");
  await wait("Ganador · Sur");
  await scan("laboratorio");
  await click("Cargar liga de ejemplo");
  await page.getByText("Sur · 2 victorias", { exact: false }).waitFor();
  await page.locator("#rules").fill('{"rules":{"version":1}}');
  await click("Simular");
  await wait("Campos no admitidos o incompletos");
  assert.deepEqual(errors, []);
  console.log("Colaboración y revocación verificadas");
} catch (error) {
  console.error(errors, page.url());
  throw error;
} finally {
  await browser.close();
}
