import { parse } from "acorn";
import { readFileSync, globSync } from "node:fs";
import { dirname, join } from "node:path";
import assert from "node:assert/strict";

const graph = new Map();
const bodies = new Map();
const functions = new Set([
  "ArrowFunctionExpression",
  "FunctionExpression",
  "FunctionDeclaration",
]);
const decisions = new Set([
  "IfStatement",
  "ConditionalExpression",
  "LogicalExpression",
  "CatchClause",
  "ForStatement",
  "ForOfStatement",
  "ForInStatement",
  "WhileStatement",
  "DoWhileStatement",
  "SwitchCase",
]);
const legacy = JSON.parse(readFileSync("scripts/complexity.json"));

function inspect(node, file, source, edges, key) {
  if (!node?.type) return 0;
  if (node.type === "ImportExpression")
    throw Error("Importación dinámica sin revisar en " + file);
  if (node.source && /^(Import|Export)/.test(node.type)) {
    const path = node.source.value;
    assert(
      path.startsWith("./") || path.startsWith("../"),
      "Dependencia externa en " + file,
    );
    edges.add(join(dirname(file), path));
  }
  let score = Number(decisions.has(node.type));
  for (const value of Object.values(node)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      if (child?.type)
        score += inspect(
          child,
          file,
          source,
          edges,
          node.key?.name ?? node.id?.name,
        );
    }
  }
  if (!functions.has(node.type)) return score;
  const name = file + "#" + (node.id?.name ?? key ?? node.start);
  assert(
    score <=
      (node.type === "ArrowFunctionExpression" ? 12 : (legacy[name] ?? 12)),
    name + " complejidad " + score,
  );
  const body = source.slice(node.body.start, node.body.end).trim();
  if (body.length >= 120) {
    assert(!bodies.has(body), name + " duplica " + bodies.get(body));
    bodies.set(body, name);
  }
  return 0;
}

function visit(file, stack = []) {
  assert(!stack.includes(file), [...stack, file].join(" -> "));
  assert(graph.has(file), "Módulo fuera del dominio " + file);
  for (const dep of graph.get(file)) visit(dep, [...stack, file]);
}

for (const file of globSync("**/*.js", {
  exclude: [
    "node_modules/**",
    "tests/**",
    "scripts/**",
    ".wrangler/**",
    "eslint.config.js",
  ],
})) {
  const source = readFileSync(file, "utf8");
  const edges = new Set();
  inspect(
    parse(source, { ecmaVersion: "latest", sourceType: "module" }),
    file,
    source,
    edges,
  );
  graph.set(file, edges);
}
assert(graph.has("worker.js"));
for (const file of graph.keys()) visit(file);
console.log(graph.size + " módulos comprobados");
