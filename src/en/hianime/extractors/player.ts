// HiAnime: VidPlay (vidtube) and MegaPlay embeds, through their getSources endpoints. Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
//
// VidPlay answers getSources with a plain file. MegaPlay now encrypts both getSources and
// getSourcesNew into `enc`, so it hands back nothing playable here; it stays last in the order.
import type { MediaClient, VideoSource } from "@sdk/media";
import { type Category, UA } from "../api.js";
import { streams, subtitlesFrom } from "./streams.js";

export const PLAYER_HOST = /^https?:\/\/(?:[a-z0-9-]+\.)?(?:vidtube\.[a-z]+|megaplay\.[a-z]+)/i;

export function sourcesUrl(base: string, dataId: string, type: string): string {
  const path = /megaplay\.[a-z]+/i.test(base) ? "/stream/getSourcesNew" : "/stream/getSources";
  return `${base}${path}?id=${dataId}&type=${type}`;
}

/** The cut (sub/hsub/dub) an embed URL was issued for: the data-id is shared, the audio is `type`. */
export const cutOf = (embed: string) => /\/(sub|hsub|dub)\/?(?:[?#]|$)/i.exec(embed)?.[1] ?? null;

interface SourcesJSON {
  sources?: { file?: string } | { file?: string }[];
  tracks?: { file?: string; kind?: string; label?: string; default?: boolean }[];
}

export async function extractPlayer(client: MediaClient, embed: string, site: string, category: Category, label: string): Promise<VideoSource[]> {
  const base = /^(https?:\/\/[^/]+)/.exec(embed)?.[1] ?? "https://vidtube.site";
  const page = (await client.get(embed, { headers: { "User-Agent": UA, Referer: `${site}/` }, ensureSuccess: false })).body;
  const dataId = /data-id="(\d+)"/.exec(page)?.[1];
  if (!dataId) throw new Error("HiAnime: no embed id");
  const response = await client.get(sourcesUrl(base, dataId, cutOf(embed) ?? category), {
    headers: { "User-Agent": UA, Referer: embed, "X-Requested-With": "XMLHttpRequest" },
    ensureSuccess: false,
  });
  let json: SourcesJSON | null;
  try {
    json = JSON.parse(response.body || "null") as SourcesJSON | null;
  } catch {
    throw new Error("HiAnime: bad getSources");
  }
  const sources = json?.sources;
  const file = Array.isArray(sources) ? sources[0]?.file : sources?.file;
  if (!file) throw new Error("HiAnime: no stream file");
  return streams(client, file, { "User-Agent": UA, Referer: `${base}/`, Origin: base }, category, subtitlesFrom(json?.tracks), label);
}
