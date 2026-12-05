// ArabAnime media source. Port of yuzono/anime-extensions src/ar/arabanime v3 (Apache-2.0, (c) Yuzono contributors).
import { defineMediaExtension, FormBody, type MediaDetail, type MediaItem, MediaSource, prelude, type VideoSource } from "@sdk/media";

interface AnimeItem { anime_cover_image_url: string; anime_id: string; anime_name: string; info_src: string }
interface SearchResponse { Shows: string[] }
interface ShowData {
  show: Array<{ anime_cover_image_url: string; anime_description: string; anime_genres: string; anime_id: number; anime_name: string }>;
  EPS: Array<{ episode_name: string; episode_number: number; "info-src": string }>;
}
interface WatchData { ep_info: Array<{ stream_servers: string[] }> }

class ArabAnime extends MediaSource {
  readonly id = "arabanime";
  readonly name = "ArabAnime";
  readonly lang = "ar";
  readonly defaultBaseUrl = "https://www.arabanime.net";

  private decodeText(encoded: string): string { return prelude().atob(encoded); }
  private decode<T>(encoded: string): T { return JSON.parse(this.decodeText(encoded)) as T; }

  override async search(query: string, page: number): Promise<MediaItem[]> {
    if (query.trim()) {
      const body = new FormBody().add("searchq", query.trim()).build();
      const document = (await this.client.post(`${this.baseUrl}/searchq`, body)).asJsoup();
      return document.select("div.show").map((element) => {
        const anchor = element.selectFirst("a");
        const url = anchor?.attr("abs:href") || "";
        const title = element.selectFirst("h3")?.text() || "";
        return { id: url.replace(/^https?:\/\/[^/]+\//, ""), title, url, cover: element.selectFirst("img")?.attr("abs:src") || null, type: "anime" as const, sourceId: this.sourceId };
      }).filter((item) => Boolean(item.url && item.title));
    }
    const data = await this.client.json<SearchResponse>(`${this.baseUrl}/api?page=${page || 1}`);
    return (data?.Shows ?? []).flatMap((encoded) => {
      try {
        const item = this.decode<AnimeItem>(encoded);
        return [{ id: item.info_src.replace(/^https?:\/\/[^/]+\//, ""), title: item.anime_name, url: item.info_src, cover: item.anime_cover_image_url, type: "anime" as const, sourceId: this.sourceId }];
      } catch { return []; }
    });
  }

  override async getDetail(url: string): Promise<MediaDetail> {
    const absolute = /^https?:/.test(url) ? url : `${this.baseUrl}/${url.replace(/^\//, "")}`;
    const document = (await this.client.get(absolute)).asJsoup();
    const encoded = document.selectFirst("div#data")?.text() || "";
    const data = this.decode<ShowData>(encoded);
    const show = data.show[0];
    const episodes = data.EPS.map((episode) => ({
      id: episode["info-src"], number: episode.episode_number,
      title: episode.episode_name, url: /^https?:/.test(episode["info-src"]) ? episode["info-src"] : `${this.baseUrl}/${episode["info-src"].replace(/^\//, "")}`,
    })).sort((a, b) => a.number - b.number);
    return {
      id: absolute, title: show.anime_name, url: absolute, cover: show.anime_cover_image_url,
      description: show.anime_description || null,
      genres: show.anime_genres.split(/\s*,\s*/).filter(Boolean), episodes,
      type: "anime", sourceId: this.sourceId,
    };
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const document = (await this.client.get(episodeUrl)).asJsoup();
    const encoded = document.selectFirst("div#datawatch")?.text();
    if (!encoded) throw new Error("ArabAnime: missing watch data");
    const data = this.decode<WatchData>(encoded);
    const serverPage = this.decodeText(data.ep_info[0]?.stream_servers[0] || "");
    const serverDocument = (await this.client.get(serverPage, { referer: episodeUrl })).asJsoup();
    const sources: VideoSource[] = [];
    for (const option of serverDocument.select("option")) {
      let embed = "";
      try { embed = this.decodeText(option.attr("data-src")); } catch { continue; }
      if (!embed.includes(`${this.baseUrl}/embed`)) continue;
      const embedDocument = (await this.client.get(embed, { referer: serverPage })).asJsoup();
      for (const source of embedDocument.select("source")) {
        const videoUrl = source.attr("abs:src");
        if (!videoUrl || videoUrl.includes("static")) continue;
        const rawQuality = source.attr("label") || "auto";
        sources.push({ url: videoUrl, quality: rawQuality === "auto" || rawQuality.endsWith("p") ? rawQuality : `${rawQuality}p`, container: videoUrl.includes(".m3u8") ? "hls" : "mp4", headers: { Referer: embed }, kind: "sub", label: option.text() || "ArabAnime", subtitles: [] });
      }
    }
    return sources.sort((a, b) => Number.parseInt(b.quality) - Number.parseInt(a.quality));
  }
}

export default defineMediaExtension(new ArabAnime());
