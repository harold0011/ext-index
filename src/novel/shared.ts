// Clean-room configurable LNReader/Yorin book-file adapter; no provider code or live catalog URL is embedded.
const { fetchText } = require("@libs/fetch");
const { storage } = require("@libs/storage");
const { load } = require("cheerio");

export type CatalogShape = "table" | "cards" | "bookshelf";

interface AdapterOptions {
  id: string;
  name: string;
  shape: CatalogShape;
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

export function createBookPlugin(options: AdapterOptions): any {
  return new (class ConfigurableBookPlugin {
    readonly id = options.id;
    readonly name = options.name;
    readonly version = "1.0.0";
    readonly icon = "novel-source.svg";
    readonly pluginSettings = {
      baseUrl: { value: "", label: "Base URL", type: "Text" },
      searchPath: { value: "/search?q={query}&page={page}", label: "Search path template", type: "Text" },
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
      if (options.shape === "table") {
        $("#tablelibgen tr, table.catalog tbody tr, table.c tbody tr").each((_: number, row: any) => {
          const cells = $(row).find("td");
          if (!cells.length) return;
          const link = $(row).find('a[href*="md5="], a[href*="/book/"], a.book-title, td a').first();
          const href = link.attr("href")?.trim();
          const name = link.text().trim() || $(cells[0]).text().trim();
          if (href && name) out.push({ name, path: pathOf(href), cover: attr($, row, "img", "src") || undefined });
        });
      } else if (options.shape === "cards") {
        $("z-bookcard, [data-book-card], article.book-card").each((_: number, card: any) => {
          const href = $(card).attr("href") || attr($, card, 'a[href*="/book/"], a[href*="/md5/"]', "href");
          const name = text($, card, '[slot="title"], .book-title, h2, h3') || $(card).attr("data-title") || "";
          const cover = attr($, card, "img", "data-src") || attr($, card, "img", "src");
          if (href && name) out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : undefined });
        });
      } else {
        $(".book-card, .book-item, li.book").each((_: number, card: any) => {
          const href = attr($, card, 'a[href*="/md5/"], a[href*="/book/"], a.book-title', "href");
          const name = text($, card, ".book-title, h2, h3") || $(card).find("img").attr("data-title")?.trim() || "";
          const cover = attr($, card, "img", "data-src") || attr($, card, "img", "src");
          if (href && name) out.push({ name, path: pathOf(href), cover: cover ? absolute(this.baseUrl(), cover) : undefined });
        });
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
      const $ = load(await fetchText(absolute(this.baseUrl(), novelPath)));
      const files: any[] = [];
      $('a[href]').each((_: number, link: any) => {
        const href = $(link).attr("href")?.trim() ?? "";
        const format = fileFormat(href, `${$(link).attr("data-format") ?? ""} ${$(link).text()}`);
        if (!href || !format) return;
        const sizeText = $(link).attr("data-size")?.trim();
        const size = sizeText && /^\d+$/.test(sizeText) ? Number(sizeText) : undefined;
        files.push({
          url: absolute(this.baseUrl(), href),
          format,
          name: $(link).attr("download")?.trim() || $(link).text().trim() || undefined,
          ...(size !== undefined ? { size } : {}),
          headers: { Referer: this.baseUrl() },
        });
      });
      return files;
    }

    resolveUrl(path: string): string {
      return absolute(this.baseUrl(), path);
    }
  })();
}
