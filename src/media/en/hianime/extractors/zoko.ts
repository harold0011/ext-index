// HiAnime: the Zoko embed, whose page carries the whole player config in one blob. Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
//
// No sources endpoint and no key to chase: the config is Base64 of the JSON XOR'd with a fixed
// key (keys.ts). One GET. The CDN hands out URLs per embed fetch and stops answering a while
// later, so they are resolved at play time and never cached.
import { type MediaClient, prelude, utf8Decode, type VideoSource } from "@sdk/media";
import { type Category, UA } from "../api.js";
import { ZOKO_KEY } from "../keys.js";
import { streams, subtitlesFrom } from "./streams.js";

export const ZOKO_HOST = /^https?:\/\/(?:[a-z0-9-]+\.)?zokoanime\.[a-z]+/i;

interface ZokoConfig {
  src?: string;
  subtitles?: { src?: string; lang?: string; label?: string; default?: boolean }[];
}

export function zokoConfig(html: string): ZokoConfig | null {
  const blob = /window\.__P\s*=\s*"([^"]+)"/.exec(html)?.[1];
  if (!blob) return null;
  const bytes = prelude().base64ToBytes(blob).map((byte, index) => byte ^ ZOKO_KEY.charCodeAt(index % ZOKO_KEY.length));
  try {
    return JSON.parse(utf8Decode(Uint8Array.from(bytes))) as ZokoConfig;
  } catch {
    return null;
  }
}

export async function extractZoko(client: MediaClient, embed: string, site: string, category: Category, label: string): Promise<VideoSource[]> {
  const base = /^(https?:\/\/[^/]+)/.exec(embed)?.[1] ?? "https://zokoanime.video";
  const html = (await client.get(embed, { headers: { "User-Agent": UA, Referer: `${site}/` }, ensureSuccess: false })).body;
  const config = zokoConfig(html);
  if (!config?.src) throw new Error("HiAnime: no Zoko stream");
  return streams(client, config.src, { "User-Agent": UA, Referer: `${base}/`, Origin: base }, category, subtitlesFrom(config.subtitles), label);
}
