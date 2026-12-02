// AniKoto: VidPlay (vidtube), MegaPlay and VidWish embeds through getSources(New). Port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).
//
// VidPlay answers with a plain file. MegaPlay and VidWish now return an AES-CBC `enc` blob,
// decrypted with the player's own key (keys.ts) through the host's native AES.
import { type MediaClient, prelude, type Subtitle, type VideoSource } from "@sdk/media";
import { type Category, UA } from "../api.js";
import { MEGA_AES_IV, MEGA_AES_KEY } from "../keys.js";
import { packSkew, type SkipMarkers } from "./skew.js";

export const PLAYER_HOST = /^https?:\/\/(?:[a-z0-9-]+\.)?(?:vidtube\.[a-z]+|megaplay\.[a-z]+|vidwish\.[a-z]+)/i;

export function sourcesUrl(base: string, dataId: string, type: string): string {
  const path = /(?:megaplay|vidwish)\.[a-z]+/i.test(base) ? "/stream/getSourcesNew" : "/stream/getSources";
  return `${base}${path}?id=${dataId}&type=${type}`;
}

/** The cut (sub/hsub/dub) an embed URL was issued for: the data-id is shared, the audio is `type`. */
export const cutOf = (embed: string) => /\/(sub|hsub|dub)\/?(?:[?#]|$)/i.exec(embed)?.[1] ?? null;

/** The other cut's embed, whose intro/outro markers give the subtitle skew. */
export const siblingEmbed = (embed: string) => embed.replace(/\/(dub|sub)(?=\/?($|\?))/i, (_, cut: string) => `/${cut.toLowerCase() === "dub" ? "sub" : "dub"}`);

interface SourcesJSON extends SkipMarkers {
  sources?: { file?: string } | { file?: string }[];
  enc?: string;
  tracks?: { file?: string; kind?: string; label?: string; default?: boolean }[];
}

/** A key or IV string as zero-padded bytes, in hex. */
function paddedHex(value: string, length: number): string {
  const bytes = new Array<number>(length).fill(0);
  for (let i = 0; i < value.length && i < length; i++) bytes[i] = value.charCodeAt(i) & 0xff;
  return prelude().bytesToHex(bytes);
}

const fileOf = (sources: SourcesJSON["sources"]) => (Array.isArray(sources) ? sources[0]?.file : sources?.file) ?? null;

/** A plain sources.file, else the decrypted `enc` ({file} or {sources}). */
export async function fileFromSources(json: SourcesJSON | null): Promise<string | null> {
  const plain = fileOf(json?.sources);
  if (plain) return plain;
  if (!json?.enc) return null;
  try {
    const decrypted = await prelude().aesDecrypt({ mode: "cbc", keyHex: paddedHex(MEGA_AES_KEY, 32), ivHex: paddedHex(MEGA_AES_IV, 16), dataB64: json.enc });
    const inner = JSON.parse(decrypted) as { file?: string; sources?: SourcesJSON["sources"] } | null;
    return inner?.file ?? fileOf(inner?.sources);
  } catch {
    return null;
  }
}

function subtitlesFrom(tracks: SourcesJSON["tracks"]): Subtitle[] {
  const out: Subtitle[] = [];
  for (const track of tracks ?? []) {
    if (!track?.file) continue;
    if (track.kind && track.kind !== "captions" && track.kind !== "subtitles") continue;
    out.push({ url: track.file, lang: track.label || "Sub", label: track.label || "Sub", format: /\.srt(\?|$)/i.test(track.file) ? "srt" : "vtt", default: Boolean(track.default) });
  }
  return out;
}

/** The last 32-hex-digit path segment: the CDN's encode id of a video or subtitle pack. */
function encodeId(url: string): string | null {
  return url.split("/").filter((segment) => /^[a-f0-9]{32}$/i.test(segment)).pop() ?? null;
}

/** Embed page → data-id → getSources(New) JSON. */
async function sources(client: MediaClient, site: string, base: string, embed: string, type: string): Promise<SourcesJSON | null> {
  const page = (await client.get(embed, { headers: { "User-Agent": UA, Referer: `${site}/` }, ensureSuccess: false })).body;
  const dataId = /data-id="(\d+)"/.exec(page)?.[1];
  if (!dataId) throw new Error("AniKoto: no embed id");
  const response = await client.get(sourcesUrl(base, dataId, type), { headers: { "User-Agent": UA, Referer: embed, "X-Requested-With": "XMLHttpRequest" }, ensureSuccess: false });
  try {
    return JSON.parse(response.body || "null") as SourcesJSON | null;
  } catch {
    throw new Error("AniKoto: bad getSources");
  }
}

/**
 * Embed → data-id → getSources(New). The master only: probing it for renditions hits a
 * Cloudflare-fronted CDN, and the players pick HLS renditions themselves.
 */
export async function extractPlayer(client: MediaClient, embed: string, site: string, category: Category, label: string): Promise<VideoSource[]> {
  const base = /^(https?:\/\/[^/]+)/.exec(embed)?.[1] ?? "https://vidtube.site";
  const type = cutOf(embed) ?? category;
  const json = await sources(client, site, base, embed, type);
  const file = await fileFromSources(json);
  if (!file) throw new Error("AniKoto: no stream file");
  const subtitles = subtitlesFrom(json?.tracks);
  const source: VideoSource = { url: file, quality: "auto", container: /\.m3u8(\?|$)/i.test(file) ? "hls" : "mp4", headers: { "User-Agent": UA, Referer: `${base}/`, Origin: base }, kind: category, audioLang: category === "dub" ? "en" : "ja", label, subtitles };

  // When the subtitle pack's encode id differs from the video's (common on dub), the other cut's
  // intro/outro markers give the post-OP skew, so soft subtitles line up.
  const videoId = encodeId(file);
  const subtitleId = subtitles.length ? encodeId(subtitles[0].url) : null;
  const sibling = siblingEmbed(embed);
  if (videoId && subtitleId && videoId !== subtitleId && sibling !== embed) {
    const other = await sources(client, site, base, sibling, cutOf(sibling) ?? (type === "dub" ? "sub" : "dub")).catch(() => null);
    const skew = packSkew(json, other);
    if (skew) {
      source.subtitleSkewSeconds = skew.seconds;
      source.subtitleSkewAfterSeconds = skew.afterSeconds;
    }
  }
  return [source];
}
