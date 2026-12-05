// AnimeCube (animecube.live, donghua): the source's flow, one method per app call. Port of Spyou/zangetsu-providers providers/animecube.js v1.0.5 (MIT, (c) Spyou).
import { defineMediaExtension, type HomeSection, type MediaDetail, type MediaItem, MediaSource, type SettingDef, type VideoSource } from "@sdk/media";
import * as api from "./api.js";
import { dailymotion } from "./extractors/dailymotion.js";
import { rumble } from "./extractors/rumble.js";
import { seasonToken, type VersionsMap } from "./keys.js";
import * as parse from "./parse.js";
import { DEFAULT_BASE_URL, settings } from "./settings.js";

interface SourceJSON {
  platform?: string;
  videoId?: string;
  privateId?: string;
  quality?: string;
}

class AnimeCube extends MediaSource {
  readonly id = "animecube";
  readonly name = "AnimeCube";
  readonly lang = "zh";
  readonly defaultBaseUrl = DEFAULT_BASE_URL;
  override version = "1.0.5";
  private slugs: string[] | null = null;

  override getInfo() {
    return { ...super.getInfo(), logo: `${this.baseUrl}/favicon.ico` };
  }

  override getSettings(): SettingDef[] {
    return settings();
  }

  private page(url: string, referer = `${this.baseUrl}/`): Promise<string> {
    return this.client.text(url, { headers: api.pageHeaders(referer) });
  }

  /** Row 0 is the hero carousel in the apps, so a few sorted rows are built from the catalog. */
  override async getHome(): Promise<HomeSection[]> {
    const cards = parse.cards(parse.rsc(await this.page(`${this.baseUrl}/`)), this.sourceId);
    if (!cards.length) return [];
    const updated = [...cards].sort((a, b) => (b.updatedAt < a.updatedAt ? -1 : b.updatedAt > a.updatedAt ? 1 : 0));
    const rated = [...cards].sort((a, b) => b.rating - a.rating);
    return [
      { title: "New Episodes", items: updated.slice(0, 24) },
      { title: "Top Rated", items: rated.slice(0, 24) },
      { title: "All Donghua", items: cards },
    ].filter((row) => row.items.length);
  }

  /** The sitemap lists every title (about 50); fetched once per session. */
  override async search(query: string): Promise<MediaItem[]> {
    if (!query.trim()) return [];
    this.slugs ??= parse.sitemapSlugs(await this.page(api.sitemapUrl(this.baseUrl)));
    return parse.matchSlugs(this.slugs, query).map((slug) => ({ id: slug, title: parse.titleFromSlug(slug), cover: null, url: slug, type: "anime", sourceId: this.sourceId }));
  }

  override async getDetail(url: string): Promise<MediaDetail> {
    const slug = String(url);
    return parse.detail(await this.page(api.animeUrl(this.baseUrl, slug)), slug, this.sourceId);
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const { slug, epSlug, seasonId } = api.parseEpisodeUrl(episodeUrl);
    const referer = api.animeReferer(this.baseUrl, slug);
    const season = seasonToken(await this.client.json<VersionsMap>(api.versionsUrl(this.baseUrl), { headers: api.pageHeaders(referer) }), slug, seasonId);
    if (!season) throw new Error("AnimeCube: no version token");
    const json = await this.client.json<{ sources?: SourceJSON[] }>(api.sourcesUrl(this.baseUrl, slug, epSlug, season.token, season.primaryTabId, seasonId), { headers: api.pageHeaders(referer) });
    const jobs: Promise<VideoSource[]>[] = [];
    for (const source of json?.sources ?? []) {
      const id = source.privateId || source.videoId;
      if (source.platform === "dailymotion" && id) jobs.push(dailymotion(this.client, id, source.quality, referer).catch(() => []));
      else if (source.platform === "rumble" && source.videoId) jobs.push(rumble(this.client, source.videoId, source.quality, this.baseUrl).catch(() => []));
    }
    const out = (await Promise.all(jobs)).flat();
    if (!out.length) throw new Error("AnimeCube: no playable sources");
    return out;
  }
}

export default defineMediaExtension(new AnimeCube());
