// Dailymotion, one of AnimeStream's common mirrors. Adapted from the LuciferDonghua media port of yuzono/anime-extensions src/en/luciferdonghua v21 (Apache-2.0, (c) Yuzono contributors).
// It is really a port of the public, non-password-protected path of aniyomi.lib.dailymotionextractor.DailymotionExtractor, a shared lib every AnimeStream mirror using Dailymotion depends on.
import { type MediaClient, qualitySources, toHttpUrlOrNull, type VideoSource } from "@sdk/media";

interface GeoJSON {
  error?: unknown;
  qualities?: { auto?: { url?: string }[] };
}

/** `embedUrl` is the page's own URL: Dailymotion checks it against the video's allowed embedders. */
export async function dailymotion(client: MediaClient, videoId: string, embedUrl: string): Promise<VideoSource[]> {
  const referer = "https://geo.dailymotion.com/";
  const headers = { Referer: referer };
  const geo = await client.json<GeoJSON>(`https://geo.dailymotion.com/video/${encodeURIComponent(videoId)}.json?legacy=true&embedder=${encodeURIComponent(embedUrl)}`, { headers });
  const master = geo && !geo.error ? geo.qualities?.auto?.[0]?.url : null;
  if (!master) return [];
  const template = { container: "hls" as const, headers, kind: "sub" as const, label: "Dailymotion", subtitles: [] };
  const fallback: VideoSource[] = [{ ...template, url: master, quality: "auto" }];
  const playlist = await client.text(master, { headers });
  // The #cell=… fragment Dailymotion appends to variant URLs is not part of the URL.
  const variants = qualitySources(master, playlist.replace(/#cell=[^\s]*/g, ""), template, { maxHeight: 2160, includeAuto: false });
  return variants.length ? variants : fallback;
}

/** Dailymotion embed URLs carry the video id as the `video` query parameter, else the last path segment. */
export function dailymotionVideoId(embedUrl: string): string | null {
  const url = toHttpUrlOrNull(embedUrl);
  if (!url) return null;
  return url.queryParameter("video") ?? url.pathSegments.at(-1) ?? null;
}
