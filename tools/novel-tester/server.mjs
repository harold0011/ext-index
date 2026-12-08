import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { load } from "cheerio";
import { buildNovels } from "../../scripts/lib/novels.mjs";
import { distDir } from "../../scripts/lib/extensions.mjs";

const directory = path.dirname(fileURLToPath(import.meta.url));
const host = "127.0.0.1";
const port = Number(process.env.YORIN_NOVEL_TESTER_PORT || 4178);
const adapters = new Set([
  "configurableAnnaCatalog", "configurableBookCards", "configurableBookShelf", "configurableBookTable",
  "configurableLibgenCatalog", "configurableZLibraryCatalog", "configurableZLibraryCatalogAlt",
]);

function safeBaseUrl(value) {
  const url = new URL(String(value || "").trim());
  if (!/^https?:$/.test(url.protocol)) throw new Error("Base URL must use HTTP or HTTPS.");
  if (url.username || url.password) throw new Error("Do not put credentials in the URL.");
  url.hash = "";
  return url.toString().replace(/\/$/, "");
}

function safePath(value) {
  const text = String(value || "").trim();
  if (!text) throw new Error("Choose a search result first.");
  return text;
}

function json(res, status, body) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "content-length": data.length, "cache-control": "no-store" });
  res.end(data);
}

async function bodyOf(req) {
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > 5 * 1024 * 1024) throw new Error("Request is too large (5 MiB maximum).");
    parts.push(part);
  }
  return JSON.parse(Buffer.concat(parts).toString("utf8") || "{}");
}

function requester(baseUrl) {
  const cookies = new Map();
  const request = async (input, options = {}) => {
    const url = new URL(String(input), `${baseUrl}/`);
    const headers = new Headers(options.headers || {});
    headers.set("user-agent", "Mozilla/5.0 AppleWebKit/605.1.15 Safari/605.1.15 YorinNovelTester/1");
    headers.set("accept-language", "en-US,en;q=0.9");
    const stored = cookies.get(url.host);
    if (stored?.size) headers.set("cookie", [...stored].map(([key, value]) => `${key}=${value}`).join("; "));
    const response = await fetch(url, { ...options, headers, redirect: "follow", signal: AbortSignal.timeout(30_000) });
    const jar = cookies.get(url.host) || new Map();
    for (const cookie of response.headers.getSetCookie?.() || []) {
      const pair = cookie.split(";", 1)[0];
      const split = pair.indexOf("=");
      if (split > 0) jar.set(pair.slice(0, split).trim(), pair.slice(split + 1).trim());
    }
    cookies.set(url.host, jar);
    return response;
  };
  return request;
}

async function loadPlugin({ adapter, baseUrl, searchPath, waitingPageSelector = "", waitingSeconds = "0", responseHtml = "" }) {
  if (!adapters.has(adapter)) throw new Error("Unknown adapter.");
  const settings = { baseUrl, searchPath, waitingPageSelector, waitingSeconds };
  const request = requester(baseUrl);
  const code = await readFile(path.join(distDir, "novels", `${adapter}.js`), "utf8");
  const pastedHtml = String(responseHtml || "");
  const fetchApi = async (url, options = {}) => pastedHtml
    ? new Response(pastedHtml, { status: 200, headers: { "content-type": "text/html; charset=utf-8" } })
    : request(url, options);
  const fetchText = async (url, options = {}) => {
    if (pastedHtml) return pastedHtml;
    const response = await request(url, options);
    const text = await response.text();
    if (!response.ok) throw new Error(`${response.status} ${response.statusText} from ${new URL(String(url), `${baseUrl}/`).pathname}`);
    return text;
  };
  const context = {
    module: { exports: {} }, exports: {}, URL, encodeURIComponent, setTimeout,
    require(name) {
      if (name === "cheerio") return { load };
      if (name === "@libs/storage") return { storage: { get: (key) => settings[key] } };
      if (name === "@libs/fetch") return { fetchApi, fetchText };
      throw new Error(`Unsupported plugin module: ${name}`);
    },
  };
  context.exports = context.module.exports;
  vm.createContext(context);
  vm.runInContext(code, context, { filename: `${adapter}.js`, timeout: 5_000 });
  return context.module.exports.default;
}

function clean(value) {
  return JSON.parse(JSON.stringify(value));
}

async function api(req, res) {
  const input = await bodyOf(req);
  const baseUrl = safeBaseUrl(input.baseUrl);
  const plugin = await loadPlugin({ ...input, baseUrl });
  if (input.action === "search") {
    const results = await plugin.searchNovels(String(input.query || ""), Math.max(1, Number(input.page) || 1));
    return json(res, 200, { adapter: input.adapter, site: plugin.site, count: results.length, results: clean(results) });
  }
  if (input.action === "details") {
    const novelPath = safePath(input.path);
    const novel = await plugin.parseNovel(novelPath);
    const files = typeof plugin.getBookFiles === "function" ? await plugin.getBookFiles(novelPath) : [];
    return json(res, 200, { novel: clean(novel), files: clean(files) });
  }
  throw new Error("Unknown action.");
}

async function imageProxy(url, res) {
  const baseUrl = safeBaseUrl(url.searchParams.get("base"));
  const imageUrl = new URL(String(url.searchParams.get("url") || ""));
  if (!/^https?:$/.test(imageUrl.protocol) || imageUrl.username || imageUrl.password) throw new Error("Invalid cover URL.");
  const response = await requester(baseUrl)(imageUrl, { headers: { Referer: `${baseUrl}/`, Accept: "image/avif,image/webp,image/*,*/*;q=0.8" } });
  const type = response.headers.get("content-type") || "";
  if (!response.ok || !type.toLowerCase().startsWith("image/")) throw new Error(`Cover returned ${response.status} ${type || "without an image content type"}.`);
  const data = Buffer.from(await response.arrayBuffer());
  res.writeHead(200, { "content-type": type, "content-length": data.length, "cache-control": "no-store" });
  res.end(data);
}

await buildNovels({ quiet: true });
const html = await readFile(path.join(directory, "index.html"));
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${host}:${port}`);
    if (req.method === "GET" && url.pathname === "/") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-length": html.length, "cache-control": "no-store" });
      return res.end(html);
    }
    if (req.method === "GET" && url.pathname === "/api/image") return await imageProxy(url, res);
    if (req.method === "POST" && url.pathname === "/api/test") return await api(req, res);
    json(res, 404, { error: "Not found" });
  } catch (error) {
    json(res, 400, { error: error instanceof Error ? error.message : String(error) });
  }
});

server.listen(port, host, () => {
  console.log(`Yorin novel tester: http://${host}:${port}`);
  console.log("Local only. URLs and responses are not saved.");
});
