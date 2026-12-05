// Shared AnimeKai-family flow for sibling sites. Adapted from the AniKoto media port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).
import { type HomeSection, type MediaDetail, type MediaItem, type MediaOptions, MediaSource, type SettingDef, type VideoSource } from "@sdk/media";
import * as api from "./api.js";
import { extractPlayer, PLAYER_HOST } from "./extractors/megaplay.js";
import * as parse from "./parse.js";

export interface SiblingConfig {
  id: string;
  name: string;
  defaultBaseUrl: string;
  mirrors: string[];
  watchPath?: "watch" | "anime";
}

export class AnikotoSibling extends MediaSource {
  readonly id: string;
  readonly name: string;
  readonly lang = "en";
  readonly defaultBaseUrl: string;
  override version = "1.0.0";

  constructor(private readonly config: SiblingConfig) {
    super();
    this.id = config.id;
    this.name = config.name;
    this.defaultBaseUrl = config.defaultBaseUrl;
  }

  override getInfo() {
    return { ...super.getInfo(), logo: `${this.baseUrl}/favicon.ico` };
  }

  override getSettings(): SettingDef[] {
    return [{
      key: "baseUrl",
      label: `Site address (default ${this.defaultBaseUrl})`,
      type: "enum",
      default: this.defaultBaseUrl,
      options: this.config.mirrors.map((value) => ({ value, label: value.replace(/^https?:\/\//, "").replace(/\/$/, "") })),
    }];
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
    let html = await this.page(api.searchUrl(this.baseUrl, q, page));
    if (this.config.watchPath === "anime") html = html.replace(/\/anime\//g, "/watch/");
    return parse.parseSearch(html, this.sourceId);
  }

  override async getHome(): Promise<HomeSection[]> {
    return parse.parseHome(await this.page(api.homeUrl(this.baseUrl)), this.sourceId);
  }

  override async getDetail(url: string, options?: MediaOptions): Promise<MediaDetail> {
    const slug = String(url);
    const category: api.Category = options?.category === "dub" ? "dub" : "sub";
    const detailUrl = `${this.baseUrl}/${this.config.watchPath ?? "watch"}/${encodeURIComponent(slug)}`;
    const { detail, animeId } = parse.parseDetail(await this.page(detailUrl), slug, this.sourceId);
    if (!animeId) return detail;
    const list = await this.ajax(api.episodeListUrl(this.baseUrl, animeId));
    const listHtml = typeof list === "string" ? list : "";
    // AniWave and AnimeKai dropped the old per-episode data-id. The shared parser only uses
    // data-ids, so restore a harmless placeholder to keep its proven behavior unchanged.
    const compatibleList = listHtml.replace(/<a\b(?![^>]*\bdata-id=)([^>]*\bdata-ids=)/g, '<a data-id="0"$1');
    const { episodes, sub, dub, malId } = parse.parseEpisodes(compatibleList, category);
    return { ...detail, episodes, subCount: sub, dubCount: dub, malId };
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const { category, serverIds, token } = api.parseEpisodeUrl(episodeUrl);
    if (!serverIds) throw new Error(`${this.name}: no server ids`);
    let firstError: unknown;
    try {
      const list = await this.ajax(api.serverListUrl(this.baseUrl, serverIds));
      const servers = parse.parseServers(typeof list === "string" ? list : "");
      let wanted = servers.filter((server) => category === "dub" ? server.type === "dub" : server.type === "sub" || server.type === "hsub");
      if (!wanted.length) wanted = servers;
      wanted.sort((a, b) => parse.serverRank(a.name) - parse.serverRank(b.name));
      return await this.tryServers(wanted, category);
    } catch (error) {
      if ((error as Error).name === "ChallengeError") throw error;
      firstError = error;
    }
    if (token) {
      const extra = parse.mapperServers(await this.client.json(`${api.MAPPER}${token}`, { headers: api.pageHeaders(`${this.baseUrl}/`) }), category);
      if (extra.length) {
        try {
          return await this.tryServers(extra, category);
        } catch {
          // Keep the site's original error when the mapper fallback also fails.
        }
      }
    }
    throw firstError ?? new Error(`${this.name}: no playable server`);
  }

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
    throw new Error(`${this.name}: no playable server`);
  }
}
