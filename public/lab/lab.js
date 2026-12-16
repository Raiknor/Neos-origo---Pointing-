import { tournament } from "./stages.js";
import { simulate } from "./engine.js";
import { add, el } from "../studio/dom.js";
const view = el("view");
function run() {
  view.replaceChildren();
  try {
    const { rules, frames, stage } = JSON.parse(el("rules").value);
    const result =
      stage === undefined
        ? simulate(rules, frames)
        : tournament(rules, stage, frames);
    for (const group of result.table ?? [])
      add(
        view,
        "p",
        group
          .map((row) => row.team + " · " + row.wins + " victorias")
          .join(" / "),
      );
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
el("league").onclick = async () => {
  try {
    const { rules } = await (await fetch("example.json")).json();
    delete rules.bracket;
    rules.teams.push({ id: "Centro", members: ["Centro 1"] });
    const frames = [1, 2, 3].map((n) => ({
      match: "M" + n,
      left: [9, 8],
      right: [8, 7],
    }));
    el("rules").value = JSON.stringify(
      {
        rules,
        stage: { mode: "league", groups: 1, seed: null, bonus: 0 },
        frames,
      },
      null,
      2,
    );
    run();
  } catch {
    view.textContent = "No se pudo cargar la liga.";
  }
};
