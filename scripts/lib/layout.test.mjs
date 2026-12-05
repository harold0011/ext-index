import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeSourcePaths } from "./build.mjs";
import { findExtensions, resolveExtension } from "./extensions.mjs";

test("kind directories do not affect published bundle path comments", () => {
  const code = [
    "  // src/manga/en/example/index.ts",
    "  // src/media/es/example/parse.ts",
    "  // sdk/media/index.ts",
  ].join("\n");
  assert.equal(
    normalizeSourcePaths(code),
    ["  // src/en/example/index.ts", "  // src/es/example/parse.ts", "  // sdk/media/index.ts"].join("\n"),
  );
});

test("new and legacy source queries resolve to the same stable package", () => {
  const extension = resolveExtension("src/manga/es/anzmanga");
  assert.equal(extension.pkg, "es.anzmanga");
  assert.equal(resolveExtension("src/es/anzmanga").pkg, extension.pkg);
  assert.equal(resolveExtension("es.anzmanga").pkg, extension.pkg);
});

test("every discovered source has a kind directory without changing its package ID", () => {
  const extensions = findExtensions();
  assert.equal(extensions.length, 37);
  assert.ok(extensions.every((extension) => extension.kind === "manga" || extension.kind === "media"));
  assert.equal(new Set(extensions.map((extension) => extension.pkg)).size, extensions.length);
});
