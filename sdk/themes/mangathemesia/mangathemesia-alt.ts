// Port of lib-multisrc/mangathemesia/.../MangaThemesiaAlt.kt @ 92906c0382: sites whose manga URLs
// carry a rotating numeric prefix. Caches a slug map (permanent slug -> the site's current rotated
// slug) from the site's "list-mode" listing, refreshed hourly and persisted in settings so
// getMangaUrl still resolves without a fresh fetch. Upstream's Mutex/SoftReference guard concurrent
// callers on Android; the host runs one call at a time, so a plain cache field is enough.
import {
  type Document,
  Fetch,
  type MangasPage,
  type PreferenceScreen,
  removeSuffix,
  type SManga,
  type SMangaUpdate,
  substringAfterLast,
  substringBefore,
  SwitchPreferenceCompat,
} from "@sdk";
import { MangaThemesia } from "./mangathemesia";

const DEFAULT_SLUG_REGEX = /^(\d+-)/;
const CACHE_TTL_MS = 3_600_000;

const lastSegment = (url: string): string => substringAfterLast(removeSuffix(url, "/"), "/");

export abstract class MangaThemesiaAlt extends MangaThemesia {
  protected get randomUrlPrefKey(): string {
    return "pref_auto_random_url";
  }

  protected get listUrl(): string {
    return `${this.mangaUrlDirectory}/list-mode/`;
  }

  protected get listSelector(): string {
    return "div#content div.soralist ul li a.series";
  }

  protected get slugRegex(): RegExp {
    return DEFAULT_SLUG_REGEX;
  }

  override setupPreferenceScreen(screen: PreferenceScreen): void {
    screen.addPreference(
      new SwitchPreferenceCompat({
        key: this.randomUrlPrefKey,
        title: this.intl.get("pref_dynamic_url_title"),
        summary: this.intl.get("pref_dynamic_url_summary"),
        defaultValue: true,
      }),
    );
  }

  private getRandomUrlPref(): boolean {
    return this.preferences.getBoolean(this.randomUrlPrefKey, true);
  }

  private readonly urlMapCacheKey = "url_map_cache";

  private cachedMap: Map<string, string> | null = null;
  private cachedAt = 0;

  private readUrlMapCache(): Map<string, string> {
    try {
      const json = this.preferences.getString(this.urlMapCacheKey, "{}");
      return new Map(Object.entries(JSON.parse(json) as Record<string, string>));
    } catch {
      return new Map();
    }
  }

  private writeUrlMapCache(map: Map<string, string>): void {
    this.preferences
      .edit()
      .putString(this.urlMapCacheKey, JSON.stringify(Object.fromEntries(map)))
      .apply();
  }

  protected async fetchUrlMap(): Promise<Map<string, string>> {
    const document = (await this.client.get(this.baseUrl + this.listUrl, Fetch.DOCUMENT)).asJsoup();
    const map = new Map<string, string>();
    for (const element of document.select(this.listSelector)) {
      const slug = lastSegment(element.attr("abs:href"));
      const permaSlug = slug.replace(this.slugRegex, "");
      map.set(permaSlug, slug);
    }
    return map;
  }

  /** `cached`: read the persisted map without a network fetch, as the Kotlin WebView path does. */
  private async getUrlMap(cached = false): Promise<Map<string, string>> {
    if (cached && this.cachedMap === null) return this.readUrlMapCache();
    if (this.cachedMap !== null && Date.now() - this.cachedAt < CACHE_TTL_MS) return this.cachedMap;
    const map = await this.fetchUrlMap();
    this.cachedMap = map;
    this.cachedAt = Date.now();
    this.writeUrlMapCache(map);
    return map;
  }

  protected override searchMangaParse(document: Document): MangasPage {
    const page = super.searchMangaParse(document);
    if (this.getRandomUrlPref()) page.mangas.forEach((manga) => this.toPermanentMangaUrl(manga));
    return page;
  }

  protected toPermanentMangaUrl(manga: SManga): void {
    const permaSlug = lastSegment(manga.url).replace(this.slugRegex, "");
    manga.url = `${this.mangaUrlDirectory}/${permaSlug}/`;
  }

  override async fetchMangaUpdate(manga: SManga): Promise<SMangaUpdate> {
    if (this.getRandomUrlPref()) await this.getUrlMap();
    return super.fetchMangaUpdate(manga);
  }

  override getMangaUrl(manga: SManga): string {
    if (!this.getRandomUrlPref()) return super.getMangaUrl(manga);
    const permaSlug = lastSegment(substringBefore(manga.url, "#")).replace(this.slugRegex, "");
    const resolved = this.cachedMap?.get(permaSlug) ?? permaSlug;
    return `${this.baseUrl}${this.mangaUrlDirectory}/${resolved}/`;
  }
}
