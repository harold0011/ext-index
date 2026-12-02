// HiAnime: one stream file → video sources, with each rendition of an adaptive master. Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
import { type MediaClient, qualitySources, type Subtitle, type VideoSource } from "@sdk/media";
import type { Category } from "../api.js";

interface TrackJSON {
  file?: string;
  src?: string;
  kind?: string;
  label?: string;
  lang?: string;
  default?: boolean;
}

const format = (url: string) => (/\.srt(\?|$)/i.test(url) ? "srt" : "vtt");

/** Subtitle tracks from a getSources `tracks` list or a Zoko `subtitles` list. */
export function subtitlesFrom(tracks: TrackJSON[] | undefined): Subtitle[] {
  const out: Subtitle[] = [];
  for (const track of tracks ?? []) {
    const url = track?.file ?? track?.src;
    if (!url) continue;
    if (track.kind && track.kind !== "captions" && track.kind !== "subtitles") continue;
    const lang = track.lang ?? track.label ?? "Sub";
    out.push({ url, lang, label: track.label ?? lang, format: format(url), default: Boolean(track.default) });
  }
  return out;
}

/** "auto" first so adaptive switching stays the default; a master that fails to load is just "auto". */
export async function streams(client: MediaClient, file: string, headers: Record<string, string>, category: Category, subtitles: Subtitle[], label: string): Promise<VideoSource[]> {
  const template = { container: /\.m3u8(\?|$)/i.test(file) ? ("hls" as const) : ("mp4" as const), headers, kind: category, audioLang: category === "dub" ? "en" : "ja", label, subtitles };
  if (template.container !== "hls") return [{ ...template, url: file, quality: "auto" }];
  try {
    const master = await client.get(file, { headers: { "User-Agent": headers["User-Agent"], Referer: headers.Referer } });
    return qualitySources(file, master.body, template);
  } catch (error) {
    if ((error as Error).name === "ChallengeError") throw error;
    return [{ ...template, url: file, quality: "auto" }];
  }
}
