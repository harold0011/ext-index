// AniKoto requests: URLs and headers, no network. Port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).
//
// An aniwatch-style site. Streams are not keyed by the episode id: each episode carries an
// encrypted `data-ids` (server_ids) blob, resolved through the site's own server chain:
//   /filter?keyword=                       -> slug
//   /watch/<slug>                          -> anime id (data-id) + metadata
//   /ajax/episode/list/<id>                -> anchors with data-id, num, sub, dub, data-ids
//   /ajax/server/list?servers=<server_ids> -> server list (VidPlay/HD/Vidstream/…)
//   /ajax/server?get=<link_id>             -> { url: <player embed>, skip_data }
//   <embed host>/stream/getSources(New)    -> m3u8 + subtitles (MegaPlay/VidWish: AES `enc`)
// Home is the /home page, with the recent list from the JSON API (anikotoapi.site) as fallback
// and for paging.

export const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
export const API = "https://anikotoapi.site";
/** Extra servers the episode's own list does not offer, keyed <mal>/<ep>/<timestamp>. */
export const MAPPER = "https://mapper.nekostream.site/api/mal/";

export type Category = "sub" | "dub";

export const searchUrl = (site: string, query: string, page: number) => `${site}/filter?keyword=${encodeURIComponent(query)}&page=${page || 1}`;
export const homeUrl = (site: string) => `${site}/home`;
export const watchUrl = (site: string, slug: string) => `${site}/watch/${encodeURIComponent(slug)}`;
export const recentUrl = (page: number) => `${API}/recent-anime?page=${page}&per_page=24`;
export const episodeListUrl = (site: string, animeId: string) => `${site}/ajax/episode/list/${animeId}`;
export const serverListUrl = (site: string, serverIds: string) => `${site}/ajax/server/list?servers=${encodeURIComponent(serverIds)}`;
export const serverUrl = (site: string, linkId: string) => `${site}/ajax/server?get=${encodeURIComponent(linkId)}`;

/**
 * anikoto://<cat>/<encoded server_ids>/<sub><dub>/<num>[/<mal>/<ep>/<timestamp>]. The player
 * rewrites <cat> for its Sub/Dub toggle; the mapper token is appended, never inserted, so URLs
 * saved without it still resolve (they just skip the mapper fallback).
 */
export function episodeUrl(category: Category, serverIds: string, sub: boolean, dub: boolean, number: number, token: string | null): string {
  return `anikoto://${category}/${encodeURIComponent(serverIds)}/${sub ? 1 : 0}${dub ? 1 : 0}/${number}${token ? `/${token}` : ""}`;
}

export function parseEpisodeUrl(url: string): { category: Category; serverIds: string; token: string | null } {
  const parts = String(url).replace("anikoto://", "").split("/");
  return {
    category: parts[0] === "dub" ? "dub" : "sub",
    serverIds: parts[1] ? decodeURIComponent(parts[1]) : "",
    token: parts[4] && parts[5] && parts[6] ? `${parts[4]}/${parts[5]}/${parts[6]}` : null,
  };
}

export function pageHeaders(referer: string, xhr = false): Record<string, string> {
  return { "User-Agent": UA, Referer: referer, ...(xhr ? { "X-Requested-With": "XMLHttpRequest" } : {}) };
}
