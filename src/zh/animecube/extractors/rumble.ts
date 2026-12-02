// AnimeCube: Rumble, through its embedJS API (HLS plus progressive MP4 renditions). Port of Spyou/zangetsu-providers providers/animecube.js v1.0.5 (MIT, (c) Spyou).
import type { MediaClient, VideoSource } from "@sdk/media";
import { UA } from "../api.js";

interface RumbleJSON {
  ua?: { hls?: { auto?: { url?: string } }; mp4?: Record<string, { url?: string } | undefined> };
}

export async function rumble(client: MediaClient, videoId: string, quality: string | undefined, site: string): Promise<VideoSource[]> {
  const json = await client.json<RumbleJSON>(`https://rumble.com/embedJS/u3/?request=video&ver=2&v=${encodeURIComponent(videoId)}`, { headers: { "User-Agent": UA, Referer: `${site}/` } });
  const headers = { "User-Agent": UA, Referer: "https://rumble.com/" };
  const base = { headers, kind: "sub" as const, audioLang: "zh", label: "Rumble", subtitles: [] };
  const out: VideoSource[] = [];
  const hls = json?.ua?.hls?.auto?.url;
  if (hls) out.push({ ...base, url: hls, quality: quality || "auto", container: "hls" });
  for (const [name, rendition] of Object.entries(json?.ua?.mp4 ?? {})) {
    if (rendition?.url) out.push({ ...base, url: rendition.url, quality: /^\d+$/.test(name) ? `${name}p` : name, container: "mp4" });
  }
  return out;
}
