// Rumble, one of AnimeStream's common mirrors. Adapted from the LuciferDonghua media port of yuzono/anime-extensions src/en/luciferdonghua v21 (Apache-2.0, (c) Yuzono contributors).
// It is really a port of aniyomi.lib.rumbleextractor.RumbleExtractor, a shared lib every AnimeStream mirror using Rumble depends on.
import { type MediaClient, qualitySources, type VideoSource } from "@sdk/media";

const EMBED_ID = /rumble\.com\/embed\/v([a-zA-Z0-9]+)/;

export function rumbleId(embedUrl: string): string | null {
  return EMBED_ID.exec(embedUrl)?.[1] ?? null;
}

export async function rumble(client: MediaClient, id: string, referer: string): Promise<VideoSource[]> {
  const masterUrl = `https://rumble.com/hls-vod/${id}/playlist.m3u8`;
  const headers = { Referer: referer };
  const template = { container: "hls" as const, headers, kind: "sub" as const, label: "Rumble", subtitles: [] };
  const playlist = await client.text(masterUrl, { headers });
  if (!playlist) return [];
  return qualitySources(masterUrl, playlist, template);
}
