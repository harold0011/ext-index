// AnimeCube: Dailymotion, the site's main host. Port of Spyou/zangetsu-providers providers/animecube.js v1.0.5 (MIT, (c) Spyou).
//
// Videos are embed-restricted to animecube.live, so the public metadata API answers DM010; the
// GEO endpoint with the matching `embedder` returns the HLS master. Each variant up to 1080p is
// returned as its own media playlist (a single host, no cross-host subtitle group), tallest first.
import { type MediaClient, qualitySources, type VideoSource } from "@sdk/media";
import { UA } from "../api.js";

export const geoUrl = (privateId: string, embedder: string) => `https://geo.dailymotion.com/video/${encodeURIComponent(privateId)}.json?legacy=true&embedder=${encodeURIComponent(embedder)}`;

interface GeoJSON {
  error?: unknown;
  qualities?: { auto?: { url?: string }[] };
}

export async function dailymotion(client: MediaClient, privateId: string, quality: string | undefined, embedder: string): Promise<VideoSource[]> {
  const referer = "https://geo.dailymotion.com/";
  const headers = { "User-Agent": UA, Referer: referer };
  const geo = await client.json<GeoJSON>(geoUrl(privateId, embedder), { headers });
  const master = geo && !geo.error ? geo.qualities?.auto?.[0]?.url : null;
  if (!master) return [];
  const template = { container: "hls" as const, headers, kind: "sub" as const, audioLang: "zh", label: "Dailymotion", subtitles: [] };
  const fallback: VideoSource[] = [{ ...template, url: master, quality: quality || "auto" }];
  const playlist = await client.text(master, { headers });
  // The #cell=… fragment Dailymotion appends to variant URLs is not part of the URL.
  const variants = qualitySources(master, playlist.replace(/#cell=[^\s]*/g, ""), template, { maxHeight: 1080, includeAuto: false });
  return variants.length ? variants : fallback;
}
