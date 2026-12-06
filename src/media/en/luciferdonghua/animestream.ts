// AnimeStream media theme, shared with en.donghuastream. Adapted from the LuciferDonghua media port of yuzono/anime-extensions src/en/luciferdonghua v21 (Apache-2.0, (c) Yuzono contributors).
// It is really a port of lib-multisrc/animestream's AnimeStream.kt, the theme every AnimeStream extension (including DonghuaStream) is built on.
// Filters aren't ported: the host contract has no filter UI for media sources (see docs/ADDING-A-MEDIA-SOURCE.md), only text search and settings.
import { type Document, type Element, type Episode, type HomeSection, type MediaDetail, type MediaItem, MediaSource, parseHtml, prelude, type SettingDef, type VideoSource } from "@sdk/media";

/** Taken from AnimeStream.Element.safeUrl(): a protocol-relative or relative `src`/`content` made absolute. */
function safeUrl(element: Element, attribute = "src"): string {
  const value = element.attr(attribute);
  if (value.startsWith("http")) return value;
  if (value.startsWith("//")) return `https:${value}`;
  return element.absUrl(attribute) || value;
}

/** Taken from AnimeStream.Element.getImageUrl(): the madara/mangathemesia lazy-load attribute order. */
function imageUrl(element: Element | null): string | null {
  if (!element) return null;
  const url = element.hasAttr("data-src") ? element.attr("abs:data-src")
    : element.hasAttr("data-lazy-src") ? element.attr("abs:data-lazy-src")
    : element.hasAttr("srcset") ? element.attr("abs:srcset").split(" ")[0]
    : element.attr("abs:src");
  return url ? url.split("?resize")[0] || null : null;
}

/** Taken from AnimeStream.getInfo(): the value of a `<span><b>Label:</b> value</span>` info row. */
function infoRow(infoBox: Element | null, label: string): string | null {
  const span = infoBox?.select("span").find((candidate) => candidate.text().includes(label));
  if (!span) return null;
  const link = span.selectFirst("a");
  return (link ? link.text() : span.ownText()) || null;
}

export abstract class AnimeStream extends MediaSource {
  // ============================== Settings ==============================
  protected prefQualityValues: string[] = ["1080p", "720p", "480p", "360p", "240p", "144p"];
  protected prefQualityDefault = "720p";

  override getSettings(): SettingDef[] {
    return [{ key: "quality", label: "Preferred quality", type: "enum", default: this.prefQualityDefault, options: this.prefQualityValues.map((value) => ({ value, label: value })) }];
  }

  // ============================== Listing ================================
  protected animeListPath = "anime";
  protected get animeListUrl(): string {
    return `${this.baseUrl}/${this.animeListPath}`;
  }

  protected listSelector(): string {
    return "div.listupd article a.tip";
  }

  protected itemFromElement(element: Element): MediaItem {
    const url = element.attr("abs:href");
    const title = element.selectFirst("div.tt, div.ttl")?.ownText() || element.attr("title");
    return { id: url, title, url, cover: imageUrl(element.selectFirst("img")), type: "anime", sourceId: this.sourceId };
  }

  private async listPage(url: string): Promise<MediaItem[]> {
    const document = (await this.client.get(url)).asJsoup();
    return document.select(this.listSelector()).map((element) => this.itemFromElement(element));
  }

  override async getHome(): Promise<HomeSection[]> {
    const [popular, latest] = await Promise.all([
      this.listPage(`${this.animeListUrl}/?page=1&order=popular`),
      this.listPage(`${this.animeListUrl}/?page=1&order=update`),
    ]);
    return [{ title: "Popular", items: popular }, { title: "Latest", items: latest }].filter((row) => row.items.length);
  }

  protected searchUrl(query: string, page: number): string {
    return `${this.baseUrl}/page/${page}/?s=${encodeURIComponent(query)}`;
  }

  override async search(query: string, page = 1): Promise<MediaItem[]> {
    if (!query.trim()) return [];
    return this.listPage(this.searchUrl(query, page));
  }

  // =========================== Anime details =============================
  protected animeDetailsSelector = "div.info-content, div.right ul.data";
  protected animeAltNameSelector = ".alter";
  protected animeTitleSelector = "h1.entry-title";
  protected animeThumbnailSelector = "div.thumb > img, div.limage > img";
  protected animeGenresSelector = "div.genxed > a, li:contains(Genre:) a";
  protected animeDescriptionSelector = ".entry-content[itemprop=description], .desc";
  protected animeAdditionalInfoSelector = "div.spe > span, li:has(b)";
  protected animeStatusText = "Status";
  protected animeAltNamePrefix = "Alternative name(s): ";

  protected parseStatus(status: string | null): string | undefined {
    switch (status?.trim().toLowerCase()) {
      case "completed":
        return "Completed";
      case "ongoing":
        return "Ongoing";
      default:
        return undefined;
    }
  }

  override async getDetail(url: string): Promise<MediaDetail> {
    const absolute = /^https?:/.test(url) ? url : `${this.baseUrl}/${url.replace(/^\//, "")}`;
    const document = (await this.client.get(absolute)).asJsoup();
    return this.detailFromDocument(document, absolute);
  }

  protected detailFromDocument(document: Document, url: string): MediaDetail {
    const title = document.selectFirst(this.animeTitleSelector)?.text() || this.name;
    const infoBox = document.selectFirst(this.animeDetailsSelector);
    const genres = infoBox?.select(this.animeGenresSelector).eachText() ?? [];
    const status = this.parseStatus(infoRow(infoBox, this.animeStatusText));
    const altName = document.selectFirst(this.animeAltNameSelector)?.text().trim();
    const description = [
      document.select(this.animeDescriptionSelector).last()?.text(),
      altName ? `${this.animeAltNamePrefix}${altName}` : null,
      ...(infoBox?.select(this.animeAdditionalInfoSelector).eachText() ?? []),
    ].filter((line): line is string => !!line).join("\n\n");
    return {
      id: url, title, url,
      cover: imageUrl(document.selectFirst(this.animeThumbnailSelector)),
      description: description || null,
      genres,
      status,
      // The site lists newest first; the apps expect ascending episode order.
      episodes: document.select(this.episodeListSelector()).map((element) => this.episodeFromElement(element)).sort((a, b) => a.number - b.number),
      type: "anime", sourceId: this.sourceId,
    };
  }

  // ============================== Episodes ================================
  protected episodePrefix = "Episode";

  protected episodeListSelector(): string {
    return "div.eplister > ul > li > a";
  }

  protected episodeNumber(epNum: string): number {
    return Number.parseFloat(epNum.split(" ")[0] ?? "") || 0;
  }

  protected episodeName(_element: Element, epNum: string): string {
    return `${this.episodePrefix} ${epNum}`;
  }

  protected episodeFromElement(element: Element): Episode {
    const url = element.attr("abs:href");
    const epNum = element.selectFirst(".epl-num")?.text() ?? "";
    return {
      id: url,
      number: this.episodeNumber(epNum),
      title: this.episodeName(element, epNum),
      url,
      airDate: element.selectFirst(".epl-date")?.text() || null,
    };
  }

  // ============================ Video links ===============================
  protected videoListSelector(): string {
    return "select.mirror > option[data-index], ul.mirror a[data-em]";
  }

  protected episodeIframeSelector(): string {
    return "iframe[src~=.]";
  }

  /**
   * Taken from AnimeStream.getHosterUrl(): the option/anchor's encoded payload is either a URL
   * to fetch (the mirror page embeds the actual iframe) or the mirror HTML itself, base64-encoded.
   */
  protected async hosterUrl(encodedData: string): Promise<string | null> {
    let document: Document;
    if (/^https?:\/\//.test(encodedData)) {
      document = (await this.client.get(encodedData)).asJsoup();
    } else {
      let decoded: string;
      try {
        decoded = prelude().atob(encodedData);
      } catch {
        return null;
      }
      document = parseHtml(decoded, "");
    }
    const iframe = document.selectFirst(this.episodeIframeSelector());
    if (iframe) return safeUrl(iframe, "src");
    const meta = document.selectFirst("meta[content~=.][itemprop=embedUrl]");
    return meta ? safeUrl(meta, "content") : null;
  }

  /** `embedUrl` is this site's own episode page: hosts use it to check the mirror's embed allow-list. */
  protected abstract getVideoList(url: string, name: string, embedUrl: string): Promise<VideoSource[]>;

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const document = (await this.client.get(episodeUrl)).asJsoup();
    const mirrors = document.select(this.videoListSelector());
    const jobs = mirrors.map(async (element) => {
      const encoded = element.tagName() === "option" ? element.attr("value") : element.attr("data-em");
      if (!encoded) return [];
      const url = await this.hosterUrl(encoded).catch(() => null);
      if (!url) return [];
      return this.getVideoList(url, element.text(), episodeUrl).catch(() => []);
    });
    return (await Promise.all(jobs)).flat();
  }
}
