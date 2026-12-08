// Clean-room configurable LNReader/Yorin book-file adapter; no provider code or live catalog URL is embedded.
const { fetchApi, fetchText } = require("@libs/fetch");
const { storage } = require("@libs/storage");
const { load } = require("cheerio");
declare const setTimeout: (callback: () => void, milliseconds: number) => unknown;

export type CatalogShape = "table" | "cards" | "bookshelf" | "anna" | "libgen" | "zlibrary";

interface AdapterOptions {
  id: string;
  name: string;
  shape: CatalogShape;
  searchPath?: string;
  waitingPageSelector?: string;
  waitingSeconds?: number;
}
const PLACEHOLDER_SITE = "https://example.invalid";

function text($: any, root: any, selectors: string): string {
  for (const selector of selectors.split(",")) {
    const value = $(root).find(selector.trim()).first().text().trim();
    if (value) return value;
  }
  return "";
}

function attr($: any, root: any, selectors: string, name: string): string {
  for (const selector of selectors.split(",")) {
    const value = $(root).find(selector.trim()).first().attr(name)?.trim();
    if (value) return value;
  }
  return "";
}

function imageSource($: any, root: any, selectors = "img"): string {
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

function absolute(base: string, value: string): string {
  try {
    return new URL(value, `${base}/`).toString();
  } catch {
    return value;
  }
}

function pathOf(value: string): string {
  try {
    const url = new URL(value);
    return `${url.pathname}${url.search}`;
  } catch {
    return value.startsWith("/") ? value : `/${value}`;
  }
}

function fileFormat(url: string, declared = ""): "epub" | "pdf" | null {
  const value = `${declared} ${url}`.toLowerCase();
  if (/\bpdf\b|\.pdf(?:$|[?#])/.test(value)) return "pdf";
  if (/\bepub\b|\.epub(?:$|[?#])/.test(value)) return "epub";
  return null;
}

function byteSize(value: string): number | undefined {
  const match = /(?:^|[,;\s])(\d+(?:\.\d+)?)\s*(B|KB|KIB|MB|MIB|GB|GIB)\b/i.exec(value);
  if (!match) return undefined;
  const amount = Number(match[1]);
  const powers: Record<string, number> = { B: 0, KB: 1, KIB: 1, MB: 2, MIB: 2, GB: 3, GIB: 3 };
  const size = Math.round(amount * (1024 ** powers[match[2].toUpperCase()]));
  return Number.isSafeInteger(size) ? size : undefined;
}

function zDownloadLink($: any): any {
  const primary = $('a.dlButton[href^="/dl/"], .book-details-button a[href^="/dl/"]').filter((_: number, element: any) => {
    const link = $(element);
    return link.closest("template").length === 0 && link.attr("hidden") === undefined && link.attr("aria-hidden") !== "true";
  }).first();
  if (primary.length) return primary;
  return $('a[href^="/dl/"]').filter((_: number, element: any) => {
    const link = $(element);
    return link.closest("template").length === 0 && link.attr("hidden") === undefined && link.attr("aria-hidden") !== "true";
  }).first();
}

function cleanText(value: string): string {
  return value.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim();
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export function createBookPlugin(options: AdapterOptions): any {
  return new (class ConfigurableBookPlugin {
    readonly id = options.id;
    readonly name = options.name;
    readonly version = "1.0.6";
    readonly icon = "novel-source.svg";
    readonly pluginSettings = {
      baseUrl: { value: "", label: "Base URL", type: "Text" },
      searchPath: { value: options.searchPath ?? "/search?q={query}&page={page}", label: "Search path template", type: "Text" },
      waitingPageSelector: {
        value: options.waitingPageSelector ?? "",
        label: "Waiting-page download link selector",
        type: "Text",
      },
      waitingSeconds: {
        value: String(options.waitingSeconds ?? 0),
        label: "Waiting-page delay in seconds",
        type: "Text",
      },
    };

    get site(): string {
      const configured = String(storage.get("baseUrl") ?? "").trim().replace(/\/+$/, "");
      return /^https?:\/\/[^/]+/i.test(configured) ? configured : PLACEHOLDER_SITE;
    }

    private baseUrl(): string {
      return this.site;
    }

    private searchUrl(term: string, pageNo: number): string {
      const template = String(storage.get("searchPath") ?? this.pluginSettings.searchPath.value);
      const path = template.replaceAll("{query}", encodeURIComponent(term)).replaceAll("{page}", String(pageNo));
      return absolute(this.baseUrl(), path);
    }

    private parseList(html: string): Array<{ name: string; path: string; cover?: string }> {
      const $ = load(html);
      const out: Array<{ name: string; path: string; cover?: string }> = [];
      if (options.shape === "libgen") {
        $("#tablelibgen tr, table.c tbody tr").each((_: number, row: any) => {
          const cells = $(row).find("td");
          if (cells.length < 5) return;
          const modern = cells.length >= 9 && $(row).closest("#tablelibgen").length > 0;
          const titleCell = cells.eq(modern ? 0 : 2);
          const titleLink = modern
            ? titleCell.find('a[href*="series.php"], a[href*="index.php?"]').first()
            : titleCell.find("a").first();
          const name = cleanText(titleLink.text() || titleCell.text());
          const downloadLink = $(row).find('a[href*="ads.php?md5="], a[href*="md5="]').last();
          const href = downloadLink.attr("href")?.trim() || titleLink.attr("href")?.trim();
          if (href && name) out.push({ name, path: pathOf(href) });
        });
      } else if (options.shape === "table") {
        $("#tablelibgen tr, table.catalog tbody tr, table.c tbody tr").each((_: number, row: any) => {
          const cells = $(row).find("td");
          if (!cells.length) return;
          const link = $(row).find('a[href*="md5="], a[href*="/book/"], a.book-title, td a').first();
          const href = link.attr("href")?.trim();
          const name = link.text().trim() || $(cells[0]).text().trim();
          if (href && name) out.push({ name, path: pathOf(href), cover: attr($, row, "img", "src") || undefined });
        });
      } else if (options.shape === "zlibrary") {
        $("z-bookcard").each((_: number, card: any) => {
          if ($(card).closest("[hidden], [aria-hidden=true]").length) return;
          const href = $(card).attr("href")?.trim();
          const name = cleanText($(card).find('[slot="title"]').first().text());
          const cover = imageSource($, card);
          if (href && name) out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : undefined });
        });
      } else if (options.shape === "cards") {
        $("z-bookcard, [data-book-card], article.book-card").each((_: number, card: any) => {
          const href = $(card).attr("href") || attr($, card, 'a[href*="/book/"], a[href*="/md5/"]', "href");
          const name = text($, card, '[slot="title"], .book-title, h2, h3') || $(card).attr("data-title") || "";
          const cover = imageSource($, card);
          if (href && name) out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : undefined });
        });
      } else if (options.shape === "bookshelf") {
        $(".book-card, .book-item, li.book").each((_: number, card: any) => {
          const href = attr($, card, 'a[href*="/md5/"], a[href*="/book/"], a.book-title', "href");
          const name = text($, card, ".book-title, h2, h3") || $(card).find("img").attr("data-title")?.trim() || "";
          const cover = imageSource($, card);
          if (href && name) out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : undefined });
        });
      } else {
        let cards = $("div.flex.pt-3.pb-3.border-b").toArray();
        if (!cards.length) {
          cards = $('a[href*="/md5/"]').map((_: number, link: any) => $(link).closest("div").get(0)).get();
        }
        const seen = new Set<string>();
        for (const card of cards) {
          const titleLink = $(card).find('a.js-vim-focus[href*="/md5/"]').first();
          const link = titleLink.length ? titleLink : $(card).find('a[href*="/md5/"]').filter((_: number, element: any) => cleanText($(element).text()).length > 0).first();
          const href = link.attr("href")?.trim() ?? "";
          if (!href || seen.has(href)) continue;
          const name = cleanText(link.text());
          if (!name) continue;
          seen.add(href);
          const cover = $(card).find('a[href*="/md5/"] img').first().attr("src")?.trim();
          out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : undefined });
        }
      }
      return out;
    }

    async popularNovels(pageNo: number): Promise<any[]> {
      return this.parseList(await fetchText(this.searchUrl("", pageNo)));
    }

    async searchNovels(term: string, pageNo: number): Promise<any[]> {
      return this.parseList(await fetchText(this.searchUrl(term, pageNo)));
    }

    async parseNovel(novelPath: string): Promise<any> {
      const $ = load(await fetchText(absolute(this.baseUrl(), novelPath)));
      if (options.shape === "zlibrary") {
        const name = cleanText($('h1[itemprop="name"]').first().text());
        const details = $(".details-book").first();
        const cover = details.length
          ? imageSource($, details, "img.image, .details-book-cover-container img, z-cover img")
          : imageSource($, $.root(), 'img[src*="/covers"], img[data-src*="/covers"], img[data-lazy-src*="/covers"]')
            || String($('meta[property="og:image"]').attr("content") ?? "").trim();
        return {
          path: novelPath,
          name: name || $("title").text().trim() || "Untitled",
          cover: cover ? absolute(this.baseUrl(), cover) : undefined,
          author: cleanText($(".authors a").first().text()) || undefined,
          summary: cleanText($("#bookDescriptionBox").text()) || undefined,
          chapters: [],
        };
      }
      if (options.shape === "libgen") {
        const root = $("table#main").first();
        const metadata = cleanText(root.find("tr").filter((_: number, row: any) => /Title:/.test($(row).text()) && /Author/.test($(row).text())).first().text());
        const field = (label: string): string => {
          const labels = "Title|Series|Author\\(s\\)|Author|Publisher|Year|ISBN|Language|Size|Pages";
          return new RegExp(`${label}:\\s*(.*?)(?=(?:${labels}):|$)`, "i").exec(metadata)?.[1]?.trim() ?? "";
        };
        const cover = root.find("img").first().attr("src")?.trim();
        return {
          path: novelPath,
          name: field("Title") || $("title").text().trim() || "Untitled",
          cover: cover ? absolute(this.baseUrl(), cover) : undefined,
          author: field("Author\\(s\\)") || field("Author") || undefined,
          summary: undefined,
          chapters: [],
        };
      }
      if (options.shape === "anna") {
        const root = $("div.main-inner").first();
        const title = cleanText(root.find("div.font-semibold.text-2xl").first().clone().children("span").remove().end().text());
        const author = cleanText(root.find('a[href^="/search?q="].text-base').first().text());
        const cover = root.find('div[id^="list_cover_"] img').first().attr("src")?.trim();
        const descriptionLabel = root.find("div.js-md5-top-box-description div.text-xs.text-gray-500.uppercase").filter((_: number, element: any) => $(element).text().trim().toLowerCase() === "description").first();
        const summary = cleanText(descriptionLabel.next().text());
        return {
          path: novelPath,
          name: title || $("title").text().trim() || "Untitled",
          cover: cover ? absolute(this.baseUrl(), cover) : undefined,
          author: author || undefined,
          summary: summary || undefined,
          chapters: [],
        };
      }
      const root = $("main, article, .book-details, .book-info").first().length ? $("main, article, .book-details, .book-info").first() : $.root();
      const name = text($, root, "h1, .book-title, [slot=title]") || $("title").text().trim() || "Untitled";
      const cover = attr($, root, ".book-cover img, img.cover, img", "data-src") || attr($, root, ".book-cover img, img.cover, img", "src");
      return {
        path: novelPath,
        name,
        cover: cover ? absolute(this.baseUrl(), cover) : undefined,
        author: text($, root, ".author, [rel=author], [slot=author]") || undefined,
        summary: text($, root, ".description, .summary, [itemprop=description]") || undefined,
        genres: $(root).find(".genres a, a[rel=tag]").map((_: number, element: any) => $(element).text().trim()).get().filter(Boolean).join(", ") || undefined,
        chapters: [],
      };
    }

    async parseChapter(): Promise<string> {
      return "<p>This catalog provides whole-book EPUB or PDF files.</p>";
    }

    async getBookFiles(novelPath: string): Promise<any[]> {
      const pageUrl = absolute(this.baseUrl(), novelPath);
      const $ = load(await fetchText(pageUrl));
      const files: any[] = [];
      const annaInfo = options.shape === "anna" ? cleanText($("div.main-inner div.text-gray-800").first().clone().children("script, style").remove().end().text()) : "";
      const zlibraryInfo = options.shape === "zlibrary" ? cleanText($(".bookProperty").filter((_: number, row: any) => $(row).find(".property_label").text().trim().toLowerCase().startsWith("file:")).find(".property_value").first().text()) : "";
      const pageTitle = cleanText($('h1[itemprop="name"], h1, .book-title').first().text());
      const candidateLinks = options.shape === "zlibrary" ? zDownloadLink($).toArray() : $('a[href]').toArray();
      $(candidateLinks).each((_: number, link: any) => {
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
        const genericName = /^(?:download|slow download|fast download|read)$/i.test(linkName)
          || $(link).hasClass("dlButton")
          || new RegExp(`^${format}(?:\\s*[,|•-])`, "i").test(linkName);
        files.push({
          url: absolute(this.baseUrl(), href),
          format,
          name: genericName && pageTitle ? `${pageTitle}.${format}` : linkName || `${pageTitle || options.name}.${format}`,
          ...(size !== undefined ? { size } : {}),
          headers: { Referer: pageUrl },
        });
      });
      return files;
    }

    async resolveBookFile(candidate: any, novelPath: string): Promise<any> {
      const candidateUrl = String(candidate?.url ?? "").trim();
      if (!/^https?:\/\//i.test(candidateUrl)) throw new Error("The download candidate must be an absolute HTTP(S) URL.");

      const fetchPage = async (url: string): Promise<string> => {
        if (typeof fetchApi === "function") {
          const response = await fetchApi(url, { headers: candidate.headers ?? {} });
          return await response.text();
        }
        return await fetchText(url);
      };

      // These engines mint short-lived links on their detail page. Re-read it at the instant Download is pressed,
      // just as their browser flow does, instead of reusing the candidate cached when the file sheet was opened.
      if (options.shape === "zlibrary") {
        const pageUrl = absolute(this.baseUrl(), novelPath);
        const $ = load(await fetchPage(pageUrl));
        const link = zDownloadLink($);
        const href = link.attr("href")?.trim();
        if (!href) throw new Error("The book page did not expose a fresh download link.");
        return {
          ...candidate,
          url: new URL(href, pageUrl).toString(),
          headers: { ...(candidate.headers ?? {}), Referer: pageUrl },
        };
      }

      if (options.shape === "libgen") {
        const pageUrl = absolute(this.baseUrl(), novelPath);
        const $ = load(await fetchPage(pageUrl));
        const href = $('a[href*="get.php?md5="]').first().attr("href")?.trim();
        if (!href) throw new Error("The book page did not expose a fresh keyed download link.");
        return {
          ...candidate,
          url: new URL(href, pageUrl).toString(),
          headers: { ...(candidate.headers ?? {}), Referer: pageUrl },
        };
      }

      const configuredSelector = String(storage.get("waitingPageSelector") ?? this.pluginSettings.waitingPageSelector.value).trim();
      const isKnownWaitingPage = candidateUrl.includes("/slow_download/");
      if (!configuredSelector && !isKnownWaitingPage) return candidate;

      const selector = configuredSelector || [
        'p.mb-4.text-xl.font-bold a[href]',
        'div.mb-4.text-xl.font-bold a.js-partner-download-link[href]',
        'a.js-partner-download-link[href]',
        'a[href*="/fast_download/"]',
        'a[href*="/auto_download/"]',
        'a[href$=".epub"]',
        'a[href*=".epub?"]',
        'a[href$=".pdf"]',
        'a[href*=".pdf?"]',
      ].join(", ");

      const findLink = (html: string): string => {
        const $ = load(html);
        const element = $(selector).first();
        return String(element.attr("href") ?? element.attr("data-url") ?? element.attr("data-href") ?? "").trim();
      };

      const fetchWaitingPage = async (): Promise<string> => {
        // Waiting pages may deliberately answer 403/503 while still carrying the final link. fetchText rejects
        // before a plugin can inspect such a body; fetchApi mirrors a browser navigation and leaves status handling
        // to this resolver. If the body is a real check page it contains no matching link, so the thrown error is
        // still reported as a challenge by Yorin's runtime.
        return await fetchPage(candidateUrl);
      };

      let href = findLink(await fetchWaitingPage());
      if (!href) {
        const rawSeconds = Number(storage.get("waitingSeconds") ?? this.pluginSettings.waitingSeconds.value);
        const seconds = Number.isFinite(rawSeconds) ? Math.max(0, Math.min(50, rawSeconds)) : 0;
        if (seconds > 0) {
          await delay(seconds * 1000);
          href = findLink(await fetchWaitingPage());
        }
      }
      if (!href) throw new Error("The waiting page did not expose a downloadable file link.");

      const url = new URL(href, candidateUrl).toString();
      return {
        ...candidate,
        url,
        format: candidate.format ?? fileFormat(url) ?? undefined,
        headers: { ...(candidate.headers ?? {}), Referer: candidateUrl },
      };
    }

    resolveUrl(path: string): string {
      return absolute(this.baseUrl(), path);
    }
  })();
}
