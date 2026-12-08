import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { load } from "cheerio";
import { buildNovels } from "./novels.mjs";
import { distDir, root } from "./extensions.mjs";

const fixture = (name) => readFile(path.join(root, "test/fixtures/novels", name), "utf8");

async function plugin(id, searchFixture, detailFixture = "book-detail.html") {
  await buildNovels({ quiet: true });
  const code = await readFile(path.join(distDir, "novels", `${id}.js`), "utf8");
  const settings = { baseUrl: "https://books.example.test", searchPath: "/search?q={query}&page={page}" };
  const detail = await fixture(detailFixture);
  const search = await fixture(searchFixture);
  const context = {
    module: { exports: {} },
    exports: {},
    URL,
    encodeURIComponent,
    setTimeout,
    require(name) {
      if (name === "cheerio") return { load };
      if (name === "@libs/storage") return { storage: { get: (key) => settings[key] } };
      if (name === "@libs/fetch") {
        const responseFor = (url) => (/\/(?:book|md5)\/|\/ads\.php/.test(new URL(String(url)).pathname + new URL(String(url)).search) ? detail : search);
        return {
          fetchText: async (url) => responseFor(url),
          fetchApi: async (url) => ({ status: 200, ok: true, text: async () => responseFor(url) }),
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

test("configurableAnnaCatalog parses Anna-style cards, details and slow downloads", async () => {
  const source = await plugin("configurableAnnaCatalog", "anna-search.html", "anna-detail.html");
  const results = await source.searchNovels("fixture", 1);
  assert.equal(results.length, 1);
  assert.equal(results[0].name, "Anna Theme Book One");
  assert.equal(results[0].path, "/md5/0123456789abcdef0123456789abcdef");
  assert.equal(results[0].cover, "https://books.example.test/covers/anna-fixture.jpg");
  const novel = await source.parseNovel(results[0].path);
  assert.equal(novel.name, "Anna Fixture Novel");
  assert.equal(novel.author, "Anna Fixture Author");
  assert.equal(novel.summary, "A synthetic description for the configurable adapter.");
  const files = await source.getBookFiles(results[0].path);
  assert.equal(files.length, 1);
  assert.equal(files[0].url, "https://books.example.test/slow_download/0123456789abcdef0123456789abcdef/0");
  assert.equal(files[0].format, "epub");
});

test("configurableAnnaCatalog resolves a waiting page to its final file", async () => {
  await buildNovels({ quiet: true });
  const code = await readFile(path.join(distDir, "novels", "configurableAnnaCatalog.js"), "utf8");
  const waitingPage = await fixture("waiting-page.html");
  const context = {
    module: { exports: {} }, exports: {}, URL, encodeURIComponent, setTimeout,
    require(name) {
      if (name === "cheerio") return { load };
      if (name === "@libs/storage") return { storage: { get: () => undefined } };
      if (name === "@libs/fetch") return {
        fetchText: async () => { throw new Error("resolveBookFile must inspect non-2xx waiting pages through fetchApi"); },
        fetchApi: async () => ({ status: 503, ok: false, text: async () => waitingPage }),
      };
      throw new Error(`Unexpected module ${name}`);
    },
  };
  context.exports = context.module.exports;
  vm.createContext(context);
  vm.runInContext(code, context);
  const source = context.module.exports.default;
  const resolved = await source.resolveBookFile({
    url: "https://books.example.test/slow_download/fixture/0/0",
    format: "epub",
    name: "Fixture EPUB",
  }, "/md5/fixture");
  assert.equal(resolved.url, "https://books.example.test/files/resolved-fixture.epub");
  assert.equal(resolved.headers.Referer, "https://books.example.test/slow_download/fixture/0/0");
});

for (const id of ["configurableZLibraryCatalog", "configurableZLibraryCatalogAlt"]) {
  test(`${id} independently parses Z-style cards, details and downloads`, async () => {
    const source = await plugin(id, "cards-search.html", "zlibrary-detail.html");
    assert.equal(source.pluginSettings.searchPath.value, "/s/{query}?page={page}");
    const results = await source.searchNovels("fixture", 1);
    assert.equal(results[0].name, "Card Book One");
    assert.equal(results[0].cover, "https://books.example.test/covers/card.jpg");
    const novel = await source.parseNovel(results[0].path);
    assert.equal(novel.name, "Z-Style Fixture Novel");
    assert.equal(novel.author, "Fixture Z Author");
    assert.equal(novel.cover, "https://books.example.test/covers/z-fixture.jpg");
    const files = await source.getBookFiles(results[0].path);
    assert.equal(files.length, 1);
    assert.equal(files[0].url, "https://books.example.test/dl/fixture-download-id");
    assert.equal(files[0].format, "epub");
    assert.equal(files[0].name, "Z-Style Fixture Novel.epub");
    assert.equal(files[0].size, 2516582);
    assert.equal(files[0].headers.Referer, "https://books.example.test/book/card-one");
    const resolved = await source.resolveBookFile(files[0], results[0].path);
    assert.equal(resolved.url, "https://books.example.test/dl/fixture-download-id");
    assert.equal(resolved.headers.Referer, "https://books.example.test/book/card-one");
  });
}

test("configurableLibgenCatalog parses Libgen-style tables, ads details and downloads", async () => {
  const source = await plugin("configurableLibgenCatalog", "libgen-search.html", "libgen-detail.html");
  assert.equal(source.pluginSettings.searchPath.value, "/index.php?req={query}&page={page}&res=100");
  const results = await source.searchNovels("fixture", 1);
  assert.equal(results[0].name, "Libgen Fixture Novel");
  assert.equal(results[0].path, "/ads.php?md5=0123456789abcdef0123456789abcdef");
  const novel = await source.parseNovel(results[0].path);
  assert.equal(novel.name, "Libgen Fixture Novel");
  assert.equal(novel.author, "Fixture Libgen Author");
  const files = await source.getBookFiles(results[0].path);
  assert.equal(files.length, 1);
  assert.equal(files[0].format, "epub");
  const resolved = await source.resolveBookFile(files[0], results[0].path);
  assert.equal(resolved.url, "https://books.example.test/get.php?md5=0123456789abcdef0123456789abcdef&key=fixture&format=epub");
  assert.equal(resolved.headers.Referer, "https://books.example.test/ads.php?md5=0123456789abcdef0123456789abcdef");
});

test("novels.json contains stable absolute install metadata", async () => {
  const manifest = await buildNovels({ quiet: true });
  assert.equal(manifest.length, 7);
  assert.equal(new Set(manifest.map((entry) => entry.id)).size, 7);
  assert.ok(manifest.every((entry) => entry.url.startsWith("https://") && entry.iconUrl.startsWith("https://") && entry.hasSettings));
});
