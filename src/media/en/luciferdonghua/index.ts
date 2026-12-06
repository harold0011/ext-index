// LuciferDonghua media source. Port of yuzono/anime-extensions src/en/luciferdonghua v21 (Apache-2.0, (c) Yuzono contributors).
// VidHide mirrors aren't ported: the project doesn't add packed-JS/obfuscation decoders for a single mirror when Dailymotion/Rumble/Ok.ru already play.
// The upstream "skip preview episodes" heuristic compares parsed upload timestamps; our episode model only keeps the site's display date string, which isn't safe to compare lexically, so it isn't ported either.
import { defineMediaExtension, type VideoSource } from "@sdk/media";
import { dailymotion, dailymotionVideoId } from "./extractors/dailymotion.js";
import { okru } from "./extractors/okru.js";
import { rumble, rumbleId } from "./extractors/rumble.js";
import { AnimeStream } from "./animestream.js";

class LuciferDonghua extends AnimeStream {
  readonly id = "luciferdonghua";
  readonly name = "LuciferDonghua";
  readonly lang = "en";
  readonly defaultBaseUrl = "https://luciferdonghua.in";

  protected override prefQualityValues = ["2160p", "1440p", "1080p", "720p", "480p", "360p", "240p", "144p"];
  protected override episodePrefix = "Episode";

  protected override episodeIframeSelector(): string {
    return "#embed_holder iframe[src~=.]";
  }

  // The site appends "[4K]" to the raw episode number ("170 [4K]"); strip it before parsing.
  protected override episodeNumber(epNum: string): number {
    return Number.parseFloat(epNum.replace("[4K]", "").trim().split(" ")[0] ?? "") || 0;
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
    return [];
  }

  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> {
    const sources = await super.getVideoSources(episodeUrl);
    const quality = String(this.setting("quality", "720p"));
    return sources.sort((a, b) => Number(b.quality.includes(quality)) - Number(a.quality.includes(quality)));
  }
}

export default defineMediaExtension(new LuciferDonghua());
