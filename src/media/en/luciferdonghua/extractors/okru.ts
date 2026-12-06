// Ok.ru (Odnoklassniki), one of AnimeStream's common mirrors. Adapted from the LuciferDonghua media port of yuzono/anime-extensions src/en/luciferdonghua v21 (Apache-2.0, (c) Yuzono contributors).
// It is really a port of the inline `"videos":[...]` branch of aniyomi.lib.okruextractor.OkruExtractor, a shared lib; AnimeStream's `/videoembed/` links never hit the `ondemandHls`/`ondemandDash` branches, which are for Ok.ru's own site.
import type { MediaClient, VideoSource } from "@sdk/media";

const QUALITY_NAMES: Record<string, string> = { ultra: "2160p", quad: "1440p", full: "1080p", hd: "720p", sd: "480p", low: "360p", lowest: "240p", mobile: "144p" };

interface OkruVideo {
  name: string;
  url: string;
}

export async function okru(client: MediaClient, embedUrl: string): Promise<VideoSource[]> {
  const url = embedUrl.startsWith("//") ? `https:${embedUrl}` : embedUrl;
  const document = (await client.get(url)).asJsoup();
  const raw = document.selectFirst("div[data-options]")?.attr("data-options");
  if (!raw) return [];
  let videos: OkruVideo[];
  try {
    videos = (JSON.parse(raw.replace(/\\u0026/g, "&")).videos ?? []) as OkruVideo[];
  } catch {
    return [];
  }
  const headers = { Referer: "https://ok.ru/" };
  return videos
    .filter((video) => video.url.startsWith("https://"))
    .map((video) => ({ url: video.url, quality: `Okru:${QUALITY_NAMES[video.name] ?? video.name}`, container: "mp4" as const, headers, kind: "sub" as const, label: "Ok.ru", subtitles: [] }))
    .reverse();
}
