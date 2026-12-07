import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { load } from "cheerio";
import { buildNovels } from "./novels.mjs";
import { distDir, root } from "./extensions.mjs";

const fixture = (name) => readFile(path.join(root, "test/fixtures/novels", name), "utf8");

async function plugin(id, searchFixture) {
  await buildNovels({ quiet: true });
  const code = await readFile(path.join(distDir, "novels", `${id}.js`), "utf8");
  const settings = { baseUrl: "https://books.example.test", searchPath: "/search?q={query}&page={page}" };
  const detail = await fixture("book-detail.html");
  const search = await fixture(searchFixture);
  const context = {
    module: { exports: {} },
    exports: {},
    URL,
    encodeURIComponent,
    require(name) {
      if (name === "cheerio") return { load };
      if (name === "@libs/storage") return { storage: { get: (key) => settings[key] } };
      if (name === "@libs/fetch") {
        return {
          fetchText: async (url) => (String(url).includes("/search?") ? search : detail),
        };
      }
      throw new Error(`Unexpected module ${name}`);
    },
  };
  context.exports = context.module.exports;
  vm.createContext(context);
  vm.runInContext(code, context, { filename: `${id}.js` });
  return context.module.exports.default;
}

for (const [id, fixtureName, expectedName] of [
  ["configurableBookTable", "table-search.html", "Table Book One"],
  ["configurableBookCards", "cards-search.html", "Card Book One"],
  ["configurableBookShelf", "bookshelf-search.html", "Shelf Book One"],
]) {
  test(`${id} implements search, details and whole-book files`, async () => {
    const source = await plugin(id, fixtureName);
    assert.equal(source.pluginSettings.baseUrl.label, "Base URL");
    assert.equal(source.site, "https://books.example.test");
    const results = await source.searchNovels("fixture", 2);
    assert.equal(results.length, 1);
    assert.equal(results[0].name, expectedName);
    const novel = await source.parseNovel(results[0].path);
    assert.equal(novel.name, "Fixture Novel");
    assert.equal(novel.author, "Fixture Author");
    assert.deepEqual([...novel.chapters], []);
    const files = await source.getBookFiles(results[0].path);
    assert.equal(files.length, 2);
    assert.equal(files[0].url, "https://books.example.test/files/fixture.epub");
    assert.equal(files[0].format, "epub");
    assert.equal(files[0].size, 1234);
    assert.equal(files[1].format, "pdf");
  });
}

test("novels.json contains stable absolute install metadata", async () => {
  const manifest = await buildNovels({ quiet: true });
  assert.equal(manifest.length, 3);
  assert.equal(new Set(manifest.map((entry) => entry.id)).size, 3);
  assert.ok(manifest.every((entry) => entry.url.startsWith("https://") && entry.iconUrl.startsWith("https://") && entry.hasSettings));
});
