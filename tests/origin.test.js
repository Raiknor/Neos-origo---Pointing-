import test from "node:test";
import assert from "node:assert/strict";
import { checkOrigin } from "../input.js";
const internal = "http://127.0.0.1:8787";
const preview = "https://studio.example.invalid";
const dev = { APP_ENV: "development", PREVIEW_ORIGIN: preview };
function allowed(origin, env) {
  const headers = {
    "X-Forwarded-Host": "studio.example.invalid",
    "X-Forwarded-Proto": "https",
    Forwarded: "host=studio.example.invalid;proto=https",
  };
  if (origin !== undefined) headers.Origin = origin;
  return checkOrigin(
    new Request(internal, { method: "POST", headers }),
    internal,
    env,
  );
}
test("HTTPS exacto solo en desarrollo", () => {
  assert.ok(allowed(internal));
  assert.ok(allowed(preview, dev));
  for (const env of [
    undefined,
    {},
    { ...dev, APP_ENV: "test" },
    { ...dev, APP_ENV: "production" },
  ])
    assert.equal(allowed(preview, env), false);
});
test("Origen ausente, opaco, múltiple o manipulado", () => {
  for (const source of [
    undefined,
    "null",
    preview + ".evil.invalid",
    preview + ":8888",
    preview + ", " + internal,
    preview + "@evil.invalid",
    preview + "/",
    "http://studio.example.invalid",
  ])
    assert.equal(allowed(source, dev), false);
  for (const source of [
    "https://*.example.invalid",
    "http://studio.example.invalid",
    preview + "/",
    "null",
  ])
    assert.equal(allowed(source, { ...dev, PREVIEW_ORIGIN: source }), false);
});
