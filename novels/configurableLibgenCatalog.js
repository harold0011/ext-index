// Libgen-style 1.0.8, an LNReader/Yorin novel plugin.
"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/novel/en/configurablelibgen/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);

// src/novel/shared.ts
var { fetchApi, fetchText } = require("@libs/fetch");
var { storage } = require("@libs/storage");
var { load } = require("cheerio");
var PLACEHOLDER_SITE = "https://example.invalid";
function attr($, root, selectors, name) {
  for (const selector of selectors.split(",")) {
    const value = $(root).find(selector.trim()).first().attr(name)?.trim();
    if (value) return value;
  }
  return "";
}
function imageSource($, root, selectors = "img") {
  const attributes = ["data-src", "data-lazy-src", "data-original", "data-cover", "src"];
  for (const name of attributes) {
    const value = attr($, root, selectors, name);
    if (value && !value.startsWith("data:image/")) return value;
  }
  for (const name of ["cover", "data-cover", "image", "data-image"]) {
    const value = String($(root).attr(name) ?? "").trim();
    if (value && !value.startsWith("data:image/")) return value;
  }
  const style = String($(root).find(selectors).first().attr("style") ?? "");
  return /background-image\s*:\s*url\(["']?([^"')]+)["']?\)/i.exec(style)?.[1]?.trim() ?? "";
}
function absolute(base, value) {
  try {
    return new URL(value, `${base}/`).toString();
  } catch {
    return value;
  }
}
function pathOf(value) {
  try {
    const url = new URL(value);
    return `${url.pathname}${url.search}`;
  } catch {
    return value.startsWith("/") ? value : `/${value}`;
  }
}
function fileFormat(url, declared = "") {
  const value = `${declared} ${url}`.toLowerCase();
  if (/\bpdf\b|\.pdf(?:$|[?#])/.test(value)) return "pdf";
  if (/\bepub\b|\.epub(?:$|[?#])/.test(value)) return "epub";
  return null;
}
function byteSize(value) {
  const match = /(?:^|[,;\s])(\d+(?:\.\d+)?)\s*(B|KB|KIB|MB|MIB|GB|GIB)\b/i.exec(value);
  if (!match) return void 0;
  const amount = Number(match[1]);
  const powers = { B: 0, KB: 1, KIB: 1, MB: 2, MIB: 2, GB: 3, GIB: 3 };
  const size = Math.round(amount * 1024 ** powers[match[2].toUpperCase()]);
  return Number.isSafeInteger(size) ? size : void 0;
}
function zDownloadLink($) {
  const primary = $('a.dlButton[href^="/dl/"], .book-details-button a[href^="/dl/"]').filter((_, element) => {
    const link = $(element);
    return link.closest("template").length === 0 && link.attr("hidden") === void 0 && link.attr("aria-hidden") !== "true";
  }).first();
  if (primary.length) return primary;
  return $('a[href^="/dl/"]').filter((_, element) => {
    const link = $(element);
    return link.closest("template").length === 0 && link.attr("hidden") === void 0 && link.attr("aria-hidden") !== "true";
  }).first();
}
function cleanText(value) {
  return value.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim();
}
function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}
function createBookPlugin(options) {
  return new class ConfigurableBookPlugin {
    constructor() {
      this.id = options.id;
      this.name = options.name;
      this.version = "1.0.8";
      this.icon = "novel-source.svg";
      this.pluginSettings = {
        baseUrl: { value: "", label: "Base URL", type: "Text" },
        searchPath: { value: options.searchPath ?? "/search?q={query}&page={page}", label: "Search path template", type: "Text" },
        waitingPageSelector: {
          value: options.waitingPageSelector ?? "",
          label: "Waiting-page download link selector",
          type: "Text"
        },
        waitingSeconds: {
          value: String(options.waitingSeconds ?? 0),
          label: "Waiting-page delay in seconds",
          type: "Text"
        }
      };
    }
    get site() {
      const configured = String(storage.get("baseUrl") ?? "").trim().replace(/\/+$/, "");
      return /^https?:\/\/[^/]+/i.test(configured) ? configured : PLACEHOLDER_SITE;
    }
    baseUrl() {
      return this.site;
    }
    searchUrl(term, pageNo) {
      const template = String(storage.get("searchPath") ?? this.pluginSettings.searchPath.value);
      const path = template.replaceAll("{query}", encodeURIComponent(term)).replaceAll("{page}", String(pageNo));
      return absolute(this.baseUrl(), path);
    }
    parseList(html) {
      const $ = load(html);
      const out = [];
      if (options.shape === "libgen") {
        $("#tablelibgen tr, table.c tbody tr").each((_, row) => {
          const cells = $(row).find("td");
          if (cells.length < 5) return;
          const modern = cells.length >= 9 && $(row).closest("#tablelibgen").length > 0;
          const titleCell = cells.eq(modern ? 0 : 2);
          const titleLink = modern ? titleCell.find('a[href*="series.php"], a[href*="index.php?"]').first() : titleCell.find("a").first();
          const name = cleanText(titleLink.text() || titleCell.text());
          const downloadLink = $(row).find('a[href*="ads.php?md5="], a[href*="md5="]').last();
          const href = downloadLink.attr("href")?.trim() || titleLink.attr("href")?.trim();
          if (href && name) out.push({ name, path: pathOf(href) });
        });
      } else if (options.shape === "zlibrary") {
        $("z-bookcard").each((_, card) => {
          if ($(card).closest("[hidden], [aria-hidden=true]").length) return;
          const href = $(card).attr("href")?.trim();
          const name = cleanText($(card).find('[slot="title"]').first().text());
          const cover = imageSource($, card);
          if (href && name) out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : void 0 });
        });
      } else {
        let cards = $("div.flex.pt-3.pb-3.border-b").toArray();
        if (!cards.length) {
          cards = $('a[href*="/md5/"]').map((_, link) => $(link).closest("div").get(0)).get();
        }
        const seen = /* @__PURE__ */ new Set();
        for (const card of cards) {
          const titleLink = $(card).find('a.js-vim-focus[href*="/md5/"]').first();
          const link = titleLink.length ? titleLink : $(card).find('a[href*="/md5/"]').filter((_, element) => cleanText($(element).text()).length > 0).first();
          const href = link.attr("href")?.trim() ?? "";
          if (!href || seen.has(href)) continue;
          const name = cleanText(link.text());
          if (!name) continue;
          seen.add(href);
          const cover = $(card).find('a[href*="/md5/"] img').first().attr("src")?.trim();
          out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : void 0 });
        }
      }
      return out;
    }
    async popularNovels(pageNo) {
      return this.parseList(await fetchText(this.searchUrl("", pageNo)));
    }
    async searchNovels(term, pageNo) {
      return this.parseList(await fetchText(this.searchUrl(term, pageNo)));
    }
    async parseNovel(novelPath) {
      const $ = load(await fetchText(absolute(this.baseUrl(), novelPath)));
      if (options.shape === "zlibrary") {
        const name = cleanText($('h1[itemprop="name"]').first().text());
        const details = $(".details-book").first();
        const cover2 = details.length ? imageSource($, details, "img.image, .details-book-cover-container img, z-cover img") : imageSource($, $.root(), 'img[src*="/covers"], img[data-src*="/covers"], img[data-lazy-src*="/covers"]') || String($('meta[property="og:image"]').attr("content") ?? "").trim();
        return {
          path: novelPath,
          name: name || $("title").text().trim() || "Untitled",
          cover: cover2 ? absolute(this.baseUrl(), cover2) : void 0,
          author: cleanText($(".authors a").first().text()) || void 0,
          summary: cleanText($("#bookDescriptionBox").text()) || void 0,
          chapters: []
        };
      }
      if (options.shape === "libgen") {
        const root2 = $("table#main").first();
        const metadata = cleanText(root2.find("tr").filter((_, row) => /Title:/.test($(row).text()) && /Author/.test($(row).text())).first().text());
        const field = (label) => {
          const labels = "Title|Series|Author\\(s\\)|Author|Publisher|Year|ISBN|Language|Size|Pages";
          return new RegExp(`${label}:\\s*(.*?)(?=(?:${labels}):|$)`, "i").exec(metadata)?.[1]?.trim() ?? "";
        };
        const cover2 = root2.find("img").first().attr("src")?.trim();
        return {
          path: novelPath,
          name: field("Title") || $("title").text().trim() || "Untitled",
          cover: cover2 ? absolute(this.baseUrl(), cover2) : void 0,
          author: field("Author\\(s\\)") || field("Author") || void 0,
          summary: void 0,
          chapters: []
        };
      }
      const root = $("div.main-inner").first();
      const title = cleanText(root.find("div.font-semibold.text-2xl").first().clone().children("span").remove().end().text());
      const author = cleanText(root.find('a[href^="/search?q="].text-base').first().text());
      const cover = root.find('div[id^="list_cover_"] img').first().attr("src")?.trim();
      const descriptionLabel = root.find("div.js-md5-top-box-description div.text-xs.text-gray-500.uppercase").filter((_, element) => $(element).text().trim().toLowerCase() === "description").first();
      const summary = cleanText(descriptionLabel.next().text());
      return {
        path: novelPath,
        name: title || $("title").text().trim() || "Untitled",
        cover: cover ? absolute(this.baseUrl(), cover) : void 0,
        author: author || void 0,
        summary: summary || void 0,
        chapters: []
      };
    }
    async parseChapter() {
      return "<p>This catalog provides whole-book EPUB or PDF files.</p>";
    }
    async getBookFiles(novelPath) {
      const pageUrl = absolute(this.baseUrl(), novelPath);
      const $ = load(await fetchText(pageUrl));
      const files = [];
      const annaInfo = options.shape === "anna" ? cleanText($("div.main-inner div.text-gray-800").first().clone().children("script, style").remove().end().text()) : "";
      const zlibraryInfo = options.shape === "zlibrary" ? cleanText($(".bookProperty").filter((_, row) => $(row).find(".property_label").text().trim().toLowerCase().startsWith("file:")).find(".property_value").first().text()) : "";
      const pageTitle = cleanText($('h1[itemprop="name"], h1, .book-title').first().text());
      const candidateLinks = options.shape === "zlibrary" ? zDownloadLink($).toArray() : $("a[href]").toArray();
      $(candidateLinks).each((_, link) => {
        const href = $(link).attr("href")?.trim() ?? "";
        const isAnnaDownload = options.shape === "anna" && href.includes("/slow_download/");
        const isZlibraryDownload = options.shape === "zlibrary" && /^\/dl\//.test(href);
        const isLibgenDownload = options.shape === "libgen" && /get\.php\?md5=/i.test(href);
        if (options.shape === "zlibrary" && !isZlibraryDownload) return;
        if (options.shape === "libgen" && !isLibgenDownload) return;
        const declared = `${$(link).attr("data-format") ?? ""} ${$(link).text()} ${isAnnaDownload ? annaInfo : ""} ${isZlibraryDownload ? zlibraryInfo : ""}`;
        const format = fileFormat(href, declared) ?? (isLibgenDownload ? "epub" : null);
        if (!href || !format) return;
        const sizeText = $(link).attr("data-size")?.trim() ?? "";
        const size = /^\d+$/.test(sizeText) ? Number(sizeText) : byteSize(`${sizeText} ${isZlibraryDownload ? zlibraryInfo : ""}`);
        const linkName = $(link).attr("download")?.trim() || cleanText($(link).text());
        const genericName = /^(?:download|slow download|fast download|read)$/i.test(linkName) || $(link).hasClass("dlButton") || new RegExp(`^${format}(?:\\s*[,|•-])`, "i").test(linkName);
        files.push({
          url: absolute(this.baseUrl(), href),
          format,
          name: genericName && pageTitle ? `${pageTitle}.${format}` : linkName || `${pageTitle || options.name}.${format}`,
          ...size !== void 0 ? { size } : {},
          headers: { Referer: pageUrl }
        });
      });
      return files;
    }
    async resolveBookFile(candidate, novelPath) {
      const candidateUrl = String(candidate?.url ?? "").trim();
      if (!/^https?:\/\//i.test(candidateUrl)) throw new Error("The download candidate must be an absolute HTTP(S) URL.");
      const fetchPage = async (url2) => {
        if (typeof fetchApi === "function") {
          const response = await fetchApi(url2, { headers: candidate.headers ?? {} });
          return await response.text();
        }
        return await fetchText(url2);
      };
      if (options.shape === "zlibrary") {
        const pageUrl = absolute(this.baseUrl(), novelPath);
        const $ = load(await fetchPage(pageUrl));
        const link = zDownloadLink($);
        const href2 = link.attr("href")?.trim();
        if (!href2) throw new Error("The book page did not expose a fresh download link.");
        return {
          ...candidate,
          url: new URL(href2, pageUrl).toString(),
          headers: { ...candidate.headers ?? {}, Referer: pageUrl }
        };
      }
      if (options.shape === "libgen") {
        const pageUrl = absolute(this.baseUrl(), novelPath);
        const $ = load(await fetchPage(pageUrl));
        const href2 = $('a[href*="get.php?md5="]').first().attr("href")?.trim();
        if (!href2) throw new Error("The book page did not expose a fresh keyed download link.");
        return {
          ...candidate,
          url: new URL(href2, pageUrl).toString(),
          headers: { ...candidate.headers ?? {}, Referer: pageUrl }
        };
      }
      const configuredSelector = String(storage.get("waitingPageSelector") ?? this.pluginSettings.waitingPageSelector.value).trim();
      const isKnownWaitingPage = candidateUrl.includes("/slow_download/");
      if (!configuredSelector && !isKnownWaitingPage) return candidate;
      const selector = configuredSelector || [
        "p.mb-4.text-xl.font-bold a[href]",
        "div.mb-4.text-xl.font-bold a.js-partner-download-link[href]",
        "a.js-partner-download-link[href]",
        'a[href*="/fast_download/"]',
        'a[href*="/auto_download/"]',
        'a[href$=".epub"]',
        'a[href*=".epub?"]',
        'a[href$=".pdf"]',
        'a[href*=".pdf?"]'
      ].join(", ");
      const findLink = (html) => {
        const $ = load(html);
        const element = $(selector).first();
        return String(element.attr("href") ?? element.attr("data-url") ?? element.attr("data-href") ?? "").trim();
      };
      const fetchWaitingPage = async () => {
        return await fetchPage(candidateUrl);
      };
      let href = findLink(await fetchWaitingPage());
      if (!href) {
        const rawSeconds = Number(storage.get("waitingSeconds") ?? this.pluginSettings.waitingSeconds.value);
        const seconds = Number.isFinite(rawSeconds) ? Math.max(0, Math.min(50, rawSeconds)) : 0;
        if (seconds > 0) {
          await delay(seconds * 1e3);
          href = findLink(await fetchWaitingPage());
        }
      }
      if (!href) throw new Error("The waiting page did not expose a downloadable file link.");
      const url = new URL(href, candidateUrl).toString();
      return {
        ...candidate,
        url,
        format: candidate.format ?? fileFormat(url) ?? void 0,
        headers: { ...candidate.headers ?? {}, Referer: candidateUrl }
      };
    }
    resolveUrl(path) {
      return absolute(this.baseUrl(), path);
    }
  }();
}

// src/novel/en/configurablelibgen/index.ts
var index_default = createBookPlugin({
  id: "configurableLibgenCatalog",
  name: "Libgen-style",
  shape: "libgen",
  searchPath: "/index.php?req={query}&page={page}&res=100"
});
