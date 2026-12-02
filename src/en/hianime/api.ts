// HiAnime requests: URLs and headers, no network. Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
//
// The site renders browse/detail/episodes server-side. The two ajax routes the player uses are
// built by the theme from a `rest_url` config, so they are spelled out:
//   /search?keyword=                           -> flw-item cards
//   /<slug>                                    -> poster, synopsis, sub/dub ticks
//   /api/theme/episode/list/<animeId>          -> { html } of ep-item anchors
//   /api/theme/episode/servers?episodeId=<id>  -> { html }, data-hash = Base64 embed URL
//   <embed>/stream/getSources(New)?id=&type=   -> m3u8 + subtitle tracks

export const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export type Category = "sub" | "dub";

export const searchUrl = (site: string, query: string) => `${site}/search?keyword=${encodeURIComponent(query)}`;
export const homeUrl = (site: string) => `${site}/home`;
export const detailUrl = (site: string, slug: string) => `${site}/${encodeURIComponent(slug)}`;
export const watchUrl = (site: string, slug: string) => `${site}/watch/${slug}`;
export const episodeListPath = (animeId: string) => `episode/list/${animeId}`;
export const serversPath = (episodeId: string) => `episode/servers?episodeId=${encodeURIComponent(episodeId)}`;
export const ajaxUrl = (site: string, path: string) => `${site}/api/theme/${path}`;

/** The episode list has no sub/dub flags, so the URL carries the cut asked for, then id and number. */
export const episodeUrl = (category: Category, episodeId: string, number: number) => `hianime://${category}/${episodeId}/${number}`;

export function parseEpisodeUrl(url: string): { category: Category; episodeId: string } {
  const parts = String(url).replace("hianime://", "").split("/");
  return { category: parts[0] === "dub" ? "dub" : "sub", episodeId: parts[1] ?? "" };
}

export function pageHeaders(referer: string, xhr = false): Record<string, string> {
  return { "User-Agent": UA, Referer: referer, ...(xhr ? { "X-Requested-With": "XMLHttpRequest" } : {}) };
}
