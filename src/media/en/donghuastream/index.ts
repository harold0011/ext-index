// DonghuaStream media source. Port of yuzono/anime-extensions src/en/donghuastream v25 (Apache-2.0, (c) Yuzono contributors).
// The StreamPlay mirror isn't ported: it needs packed-JS unpacking for a single mirror when Dailymotion/Rumble/Ok.ru already play; skipping it returns an empty list for that one server instead of failing the whole episode.
import { defineMediaExtension, type VideoSource } from "@sdk/media";
import { dailymotion, dailymotionVideoId } from "../luciferdonghua/extractors/dailymotion.js";
import { okru } from "../luciferdonghua/extractors/okru.js";
import { rumble, rumbleId } from "../luciferdonghua/extractors/rumble.js";
import { AnimeStream } from "../luciferdonghua/animestream.js";

class DonghuaStream extends AnimeStream {
  readonly id = "donghuastream";
  readonly name = "DonghuaStream";
  readonly lang = "en";
  readonly defaultBaseUrl = "https://donghuastream.org";

  protected override prefQualityValues = ["2160p", "1440p", "1080p", "720p", "480p", "360p", "240p", "144p"];

  protected override searchUrl(query: string, page: number): string {
    return `${this.baseUrl}/pagg/${page}/?s=${encodeURIComponent(query)}`;
  }

  protected override async getVideoList(url: string, name: string, embedUrl: string): Promise<VideoSource[]> {
    if (url.includes("dailymotion")) {
      const videoId = dailymotionVideoId(url);
      return videoId ? dailymotion(this.client, videoId, embedUrl) : [];
    }
    if (url.includes("rumble.com")) {
      const id = rumbleId(url);
      return id ? rumble(this.client, id, embedUrl) : [];
    }
    if (url.includes("ok.ru")) return okru(this.client, url);
    return []; // streamplay.co.in and other unrecognized mirrors
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const sources = await super.getVideoSources(episodeUrl);
    const quality = String(this.setting("quality", "720p"));
    return sources.sort((a, b) => Number(b.quality.includes(quality)) - Number(a.quality.includes(quality)));
  }
}

export default defineMediaExtension(new DonghuaStream());
