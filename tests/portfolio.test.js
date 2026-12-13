import test from "node:test";
import assert from "node:assert/strict";
import { validPortfolio } from "../blocks.js";
import fc from "fast-check";

const theme = { color: "#121212", font: "sans", spacing: 12, layout: "list" };
const valid = (type, content) =>
  validPortfolio({ theme, blocks: [{ type, title: "Historia", content }] });
test("only declarative fields, HTTPS and supported content types are accepted", () => {
  const image = {
    url: "https://example.invalid/art.jpg",
    alt: "Arte del crew",
  };
  assert(valid("image", image));
  assert(valid("gallery", [image]));
  assert(valid("link", image.url));
  assert(valid("profile", "Texto sin interpretar"));
  assert(!valid("gallery", Array(7).fill(image)));
  assert(!valid("image", { ...image, alt: "" }));
  assert(!valid("image", { ...image, onload: "test" }));
  assert(!valid("script", "test"));
  for (const url of [
    "javascript:void(0)",
    "data:text/html,x",
    "http://example.invalid",
    "https://a:b@example.invalid",
    "//example.invalid",
  ])
    assert(!valid("link", url));
});
test("arbitrary CSS is rejected even when the rest of the document is valid", () => {
  fc.assert(
    fc.property(fc.string(), (input) => {
      assert.equal(
        validPortfolio({
          theme: { ...theme, color: "url(" + input + ")" },
          blocks: [{ title: "A", type: "text", content: "B" }],
        }),
        false,
      );
    }),
    { seed: 4004 },
  );
});
