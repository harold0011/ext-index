// AnimeGG media source. Port of yuzono/anime-extensions src/en/animegg v3 (Apache-2.0, (c) Yuzono contributors).
import { defineMediaExtension, type MediaDetail, type MediaItem, MediaSource, type SettingDef, type VideoSource } from "@sdk/media";

interface GgVideo { file: string; label: string }

class AnimeGG extends MediaSource {
  readonly id = "animegg";
  readonly name = "AnimeGG";
  readonly lang = "en";
  readonly defaultBaseUrl = "https://www.animegg.org";

  override getSettings(): SettingDef[] {
    return [
      { key: "language", label: "Preferred language", type: "enum", default: "[SUBBED]", options: ["[SUBBED]", "[DUBBED]", "[RAW]"].map((value) => ({ value, label: value })) },
      { key: "quality", label: "Preferred quality", type: "enum", default: "1080", options: ["1080", "720", "480", "360"].map((value) => ({ value, label: `${value}p` })) },
    ];
  }

  override async search(query: string): Promise<MediaItem[]> {
    if (!query.trim()) return [];
    const document = (await this.client.get(`${this.baseUrl}/search/?q=${encodeURIComponent(query.trim())}`)).asJsoup();
    const items: MediaItem[] = [];
    for (const element of document.select(".mse")) {
      const title = element.selectFirst(".first h2")?.text();
      const url = element.attr("abs:href");
      if (!title || !url) continue;
      items.push({ id: url.replace(/^https?:\/\/[^/]+\//, ""), title, url, cover: element.selectFirst("img")?.attr("abs:src") || null, type: "anime", sourceId: this.sourceId });
    }
    return items;
  }

  override async getDetail(url: string): Promise<MediaDetail> {
    const absolute = /^https?:/.test(url) ? url : `${this.baseUrl}/${url.replace(/^\//, "")}`;
    const document = (await this.client.get(absolute)).asJsoup();
    const title = document.selectFirst(".media-body h1")?.text() || absolute.split("/").filter(Boolean).pop() || this.name;
    const episodes = document.select(".newmanga li div").map((element, index) => {
      const anchor = element.selectFirst(".anm_det_pop");
      const href = anchor?.attr("abs:href") || absolute;
      const strong = anchor?.selectFirst("strong")?.text() || "";
      const number = Number(/(\d+(?:\.\d+)?)(?:-\d+(?:\.\d+)?)?$/.exec(strong)?.[1] ?? index + 1);
      const episodeTitle = element.select(".anititle").text();
      return { id: href, number, title: episodeTitle || `Episode ${number}`, url: href };
    }).sort((a, b) => a.number - b.number);
    return {
      id: absolute, title, url: absolute,
      cover: document.selectFirst(".media .media-object")?.attr("abs:src") || null,
      description: document.selectFirst(".ptext")?.text() || null,
      genres: document.select(".tagscat a").eachText(), episodes,
      type: "anime", sourceId: this.sourceId,
    };
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const document = (await this.client.get(episodeUrl)).asJsoup();
    const sources: VideoSource[] = [];
    for (const iframe of document.select("iframe")) {
      let parent = iframe.parent();
      let pane = "";
      for (let depth = 0; parent && depth < 5; depth++, parent = parent.parent()) pane ||= parent.attr("id");
      const mode = pane.startsWith("dubbed") ? "dub" : pane.startsWith("raw") ? "raw" : "sub";
      const embed = iframe.attr("abs:src");
      if (!embed) continue;
      const player = await this.client.text(embed);
      const raw = /var\s+videoSources\s*=\s*([\s\S]*?);/.exec(player)?.[1];
      if (!raw) continue;
      try {
        const fixed = raw.replace(/(?<=[{,])\s*['"]?(\w+)['"]?\s*:/g, ' "$1":');
        for (const video of JSON.parse(fixed) as GgVideo[]) {
          const origin = /^https?:\/\/[^/]+/.exec(embed)?.[0] ?? this.baseUrl;
          const videoUrl = /^https?:/.test(video.file) ? video.file : `${origin}${video.file}`;
          sources.push({ url: videoUrl, quality: video.label || "auto", container: videoUrl.includes(".m3u8") ? "hls" : "mp4", headers: { Referer: origin }, kind: mode, label: "AnimeGG", subtitles: [] });
        }
      } catch { /* Try the next iframe. */ }
    }
    const language = String(this.setting("language", "[SUBBED]")).toLowerCase();
    const wantedKind = language.includes("dub") ? "dub" : language.includes("raw") ? "raw" : "sub";
    const quality = String(this.setting("quality", "1080"));
    return sources.sort((a, b) => Number(b.kind === wantedKind) - Number(a.kind === wantedKind) || Number(b.quality.includes(quality)) - Number(a.quality.includes(quality)));
  }
}

export default defineMediaExtension(new AnimeGG());
