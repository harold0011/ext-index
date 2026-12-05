// AniKoto (anikototv.bz): the source's flow, one method per app call. Port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).
import { defineMediaExtension, type HomeSection, type MediaDetail, type MediaItem, type MediaOptions, MediaSource, type SettingDef, type VideoSource } from "@sdk/media";
import * as api from "./api.js";
import { extractPlayer, PLAYER_HOST } from "./extractors/megaplay.js";
import * as parse from "./parse.js";
import { DEFAULT_BASE_URL, settings } from "./settings.js";

class AniKoto extends MediaSource {
  readonly id = "anikoto";
  readonly name = "AniKoto";
  readonly lang = "en";
  readonly defaultBaseUrl = DEFAULT_BASE_URL;
  override version = "1.0.9";

  override getInfo() {
    return { ...super.getInfo(), logo: `${this.baseUrl}/favicon.ico` };
  }

  override getSettings(): SettingDef[] {
    return settings();
  }

  private page(url: string, xhr = false): Promise<string> {
    return this.client.text(url, { headers: api.pageHeaders(`${this.baseUrl}/`, xhr) });
  }

  private async ajax(url: string): Promise<unknown> {
    return parse.ajaxResult(await this.page(url, true));
  }

  override async search(query: string, page: number): Promise<MediaItem[]> {
    const q = query.trim();
    if (!q) return [];
    return parse.parseSearch(await this.page(api.searchUrl(this.baseUrl, q, page)), this.sourceId);
  }

  override async getHome(): Promise<HomeSection[]> {
    const rows = parse.parseHome(await this.page(api.homeUrl(this.baseUrl)), this.sourceId);
    if (rows.length) return rows;
    // The JSON API's recent list when the /home scrape yields nothing.
    const items = await this.recent(1);
    return items.length ? [{ title: "Recently Updated", id: "recently-updated", items }] : [];
  }

  /** Only the recent list pages; Spotlight and Top Anime are fixed. */
  override async getHomePage(rowId: string, page: number): Promise<MediaItem[]> {
    return rowId === "recently-updated" && page >= 2 ? this.recent(page) : [];
  }

  private async recent(page: number): Promise<MediaItem[]> {
    const json = await this.client.json<{ data?: parse.ApiAnime[] }>(api.recentUrl(page), { headers: api.pageHeaders(`${this.baseUrl}/`) });
    return (json?.data ?? []).map((anime) => parse.apiCard(anime, this.sourceId)).filter((card): card is MediaItem => card !== null);
  }

  override async getDetail(url: string, options?: MediaOptions): Promise<MediaDetail> {
    const slug = String(url);
    const category: api.Category = options?.category === "dub" ? "dub" : "sub";
    const { detail, animeId } = parse.parseDetail(await this.page(api.watchUrl(this.baseUrl, slug)), slug, this.sourceId);
    if (!animeId) return detail;
    const list = await this.ajax(api.episodeListUrl(this.baseUrl, animeId));
    const { episodes, sub, dub, malId } = parse.parseEpisodes(typeof list === "string" ? list : "", category);
    return { ...detail, episodes, subCount: sub, dubCount: dub, malId };
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const { category, serverIds, token } = api.parseEpisodeUrl(episodeUrl);
    if (!serverIds) throw new Error("AniKoto: no server ids");
    let firstError: unknown;
    try {
      const list = await this.ajax(api.serverListUrl(this.baseUrl, serverIds));
      const servers = parse.parseServers(typeof list === "string" ? list : "");
      let wanted = servers.filter((server) => (category === "dub" ? server.type === "dub" : server.type === "sub" || server.type === "hsub"));
      if (!wanted.length) wanted = servers;
      wanted.sort((a, b) => parse.serverRank(a.name) - parse.serverRank(b.name));
      return await this.tryServers(wanted, category);
    } catch (error) {
      if ((error as Error).name === "ChallengeError") throw error;
      firstError = error;
    }
    // Only once the episode's own servers are exhausted: the mapper offers extra link ids for the
    // same /ajax/server route. Its `download` links all end on kwik, which refuses HTTP/1.1.
    if (token) {
      const extra = parse.mapperServers(await this.client.json(`${api.MAPPER}${token}`, { headers: api.pageHeaders(`${this.baseUrl}/`) }), category);
      if (extra.length) {
        try {
          return await this.tryServers(extra, category);
        } catch {
          // Keep the original "no playable server".
        }
      }
    }
    throw firstError;
  }

  /** Servers in order; the first that resolves to a known embed host and yields a file wins. */
  private async tryServers(servers: parse.Server[], category: api.Category): Promise<VideoSource[]> {
    for (const server of servers) {
      try {
        const result = (await this.ajax(api.serverUrl(this.baseUrl, server.linkId))) as { url?: string } | null;
        const embed = result && typeof result === "object" ? result.url : null;
        if (embed && PLAYER_HOST.test(embed)) return await extractPlayer(this.client, embed, this.baseUrl, category, server.name);
      } catch (error) {
        if ((error as Error).name === "ChallengeError") throw error;
      }
    }
    throw new Error("AniKoto: no playable server");
  }
}

export default defineMediaExtension(new AniKoto());
