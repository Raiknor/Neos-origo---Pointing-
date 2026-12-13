import { simulate } from "./engine.js";
import { add, el } from "../studio/dom.js";
const view = el("view");
function run() {
  view.replaceChildren();
  try {
    const { rules, frames } = JSON.parse(el("rules").value);
    const result = simulate(rules, frames);
    add(
      view,
      "h2",
      result.winner
        ? "Ganador · " + result.winner
        : result.status === "tie"
          ? "Empate sin resolver"
          : "Faltan rondas",
    );
    for (const entry of result.log) {
      add(
        view,
        "p",
        entry.match +
          " · " +
          entry.teams.join(" / ") +
          " · Vidas " +
          entry.lives.join(" / ") +
          " · Ronda " +
          entry.round +
          " · Réplica " +
          entry.replica,
      );
    }
  } catch (e) {
    add(
      view,
      "p",
      e instanceof SyntaxError ? "Revisa la sintaxis JSON" : e.message,
    );
  }
}
async function example() {
  const response = await fetch("example.json");
  if (!response.ok) throw Error("No se pudo cargar el ejemplo");
  el("rules").value = await response.text();
  run();
}
el("simulate").onclick = run;
el("reset").onclick = () =>
  example().catch((e) => (view.textContent = e.message));
el("rules").oninput = () => view.replaceChildren();
el("reset").click();
