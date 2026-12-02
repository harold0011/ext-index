// HiAnime (hianime.fm): the source's flow, one method per app call. Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
import { defineMediaExtension, type Episode, type HomeSection, type MediaDetail, type MediaItem, type MediaOptions, MediaSource, type SettingDef, type VideoSource } from "@sdk/media";
import * as api from "./api.js";
import { extractPlayer, PLAYER_HOST } from "./extractors/player.js";
import { extractZoko, ZOKO_HOST } from "./extractors/zoko.js";
import { kitsuStills } from "./kitsu.js";
import * as parse from "./parse.js";
import { DEFAULT_BASE_URL, settings } from "./settings.js";

/** A detail is asked for twice around pressing play (list, then getEpisodes); five minutes covers it. */
const DETAIL_TTL_MS = 5 * 60 * 1000;

class HiAnime extends MediaSource {
  readonly id = "hianime";
  readonly name = "HiAnime";
  readonly lang = "en";
  readonly defaultBaseUrl = DEFAULT_BASE_URL;
  override version = "1.2.2";
  private readonly detailCache = new Map<string, { at: number; value: MediaDetail }>();

  override getInfo() {
    return { ...super.getInfo(), logo: `${this.baseUrl}/favicon.ico` };
  }

  override getSettings(): SettingDef[] {
    return settings();
  }

  private page(url: string, referer: string, xhr = false): Promise<string> {
    return this.client.text(url, { headers: api.pageHeaders(referer, xhr) });
  }

  private async ajax(path: string, referer: string): Promise<string> {
    return parse.ajaxHtml(await this.page(api.ajaxUrl(this.baseUrl, path), referer, true));
  }

  override async search(query: string, page: number): Promise<MediaItem[]> {
    const q = query.trim();
    if (!q || page > 1) return [];
    return parse.parseSearch(await this.page(api.searchUrl(this.baseUrl, q), `${this.baseUrl}/`), this.sourceId);
  }

  override async getHome(): Promise<HomeSection[]> {
    return parse.parseHome(await this.page(api.homeUrl(this.baseUrl), `${this.baseUrl}/`), this.sourceId);
  }

  override async getDetail(url: string, options?: MediaOptions): Promise<MediaDetail> {
    const category: api.Category = options?.category === "dub" ? "dub" : "sub";
    const key = `${url}|${category}`;
    const hit = this.detailCache.get(key);
    if (hit && Date.now() - hit.at < DETAIL_TTL_MS) return hit.value;
    const detail = await this.fetchDetail(String(url), category);
    // A failed parse is not cached, or it would pin the failure for the whole window.
    if (detail.episodes.length) this.detailCache.set(key, { at: Date.now(), value: detail });
    return detail;
  }

  private async fetchDetail(slug: string, category: api.Category): Promise<MediaDetail> {
    const watchRef = api.watchUrl(this.baseUrl, slug);
    const html = await this.page(api.detailUrl(this.baseUrl, slug), `${this.baseUrl}/`);
    const { detail, animeId } = parse.parseDetail(html, slug, this.sourceId);
    if (!animeId) return detail;
    const { episodes, firstId } = parse.parseEpisodes(await this.ajax(api.episodeListPath(animeId), watchRef), category);
    detail.episodes = episodes;
    if (!firstId) return detail;
    detail.malId = parse.malIdFromServers(await this.ajax(api.serversPath(firstId), watchRef));
    const stills = await kitsuStills(this.client, detail.malId ?? null, episodes.length).catch(() => ({}) as Record<number, string>);
    for (const episode of episodes) if (stills[episode.number]) episode.thumbnail = stills[episode.number];
    return detail;
  }

  override async getEpisodes(url: string, options?: MediaOptions): Promise<Episode[]> {
    return (await this.getDetail(url, options)).episodes;
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const { category, episodeId } = api.parseEpisodeUrl(episodeUrl);
    if (!/^\d+$/.test(episodeId)) throw new Error("HiAnime: no episode id");
    const servers = parse.parseServers(await this.ajax(api.serversPath(episodeId), `${this.baseUrl}/watch/`));
    // hsub is the sub audio with hardcoded signs. No fallback to the other cut: a sub pack under a
    // Dub badge would play Japanese audio.
    const wanted = servers
      .filter((server) => (category === "dub" ? server.type === "dub" : server.type === "sub" || server.type === "hsub"))
      .sort((a, b) => parse.serverRank(a.name) - parse.serverRank(b.name));
    for (const server of wanted) {
      try {
        if (ZOKO_HOST.test(server.url)) return await extractZoko(this.client, server.url, this.baseUrl, category, server.name);
        if (PLAYER_HOST.test(server.url)) return await extractPlayer(this.client, server.url, this.baseUrl, category, server.name);
      } catch (error) {
        if ((error as Error).name === "ChallengeError") throw error;
      }
    }
    throw new Error("HiAnime: no playable server");
  }
}

export default defineMediaExtension(new HiAnime());
