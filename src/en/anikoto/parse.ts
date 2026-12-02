// AniKoto parsing: HTML and ajax JSON → cards, detail, episodes and servers. Port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).
import { type Episode, type HomeSection, type MediaDetail, type MediaItem, prelude } from "@sdk/media";
import { type Category, episodeUrl } from "./api.js";

const text = (html: string | undefined | null) => prelude().htmlText(String(html ?? "")).trim();
const year = (html: string) => /(19|20)\d{2}/.exec(html)?.[0] ?? null;
const slugFromWatch = (href: string | undefined) => /\/watch\/([^/"?#]+)/.exec(String(href ?? ""))?.[1] ?? null;
const watchHref = (chunk: string) => /href="([^"]*\/watch\/[^"]+)"/.exec(chunk)?.[1];
const poster = (chunk: string) => (/<img[^>]+data-src="([^"]+)"/.exec(chunk) ?? /<img[^>]+src="([^"]+)"/.exec(chunk))?.[1] ?? null;

function card(slug: string, title: string, cover: string | null, sourceId: string): MediaItem {
  return { id: slug, title: text(title), url: slug, cover, type: "anime", sourceId };
}

/** /filter result cards. */
export function parseSearch(html: string, sourceId: string): MediaItem[] {
  const out: MediaItem[] = [];
  const seen = new Set<string>();
  for (const chunk of html.split('<div class="item').slice(1)) {
    const slug = slugFromWatch(watchHref(chunk));
    if (!slug || seen.has(slug)) continue;
    const title = /class="name d-title"[^>]*>([^<]+)</.exec(chunk)?.[1] ?? /data-jp="([^"]+)"/.exec(chunk)?.[1];
    if (!title) continue;
    seen.add(slug);
    out.push(card(slug, title, poster(chunk), sourceId));
  }
  return out;
}

/** The JSON API's cards (anikotoapi.site); slugs are the site's. */
export interface ApiAnime {
  slug?: string;
  title?: string;
  alternative?: string;
  poster?: string;
  is_sub?: boolean;
}

export function apiCard(anime: ApiAnime | null | undefined, sourceId: string): MediaItem | null {
  if (!anime?.slug) return null;
  return { id: anime.slug, title: anime.title || anime.alternative || anime.slug, url: anime.slug, cover: anime.poster ?? null, type: "anime", sourceId, subCount: anime.is_sub ? 1 : 0, dubCount: 0 };
}

/** /home sliced into #hotest / #top-anime / #recent-update, each ending at the next one. */
function sections(html: string): Record<string, string> {
  const marks = ["hotest", "top-anime", "recent-update"]
    .map((id) => ({ id, at: html.indexOf(`id="${id}"`) }))
    .filter((mark) => mark.at >= 0)
    .sort((a, b) => a.at - b.at);
  const out: Record<string, string> = {};
  marks.forEach((mark, index) => {
    out[mark.id] = html.substring(mark.at, index + 1 < marks.length ? marks[index + 1].at : mark.at + 30000);
  });
  return out;
}

/** Spotlight cards: the title in an <h2 … d-title>, the art as a background image. */
function spotlight(segment: string, sourceId: string): MediaItem[] {
  const out: MediaItem[] = [];
  const seen = new Set<string>();
  for (const chunk of segment.split("swiper-slide item").slice(1)) {
    const slug = slugFromWatch(watchHref(chunk));
    if (!slug || seen.has(slug)) continue;
    const title = /class="title d-title"[^>]*>\s*([^<]+?)\s*</.exec(chunk)?.[1] ?? /data-jp="([^"]+)"/.exec(chunk)?.[1];
    if (!title) continue;
    const image = /background-image:\s*url\(([^)]+)\)/.exec(chunk)?.[1] ?? poster(chunk);
    seen.add(slug);
    out.push(card(slug, title, image ? image.replace(/^['"]|['"]$/g, "") : null, sourceId));
  }
  return out;
}

/** #top-anime a.item and #recent-update div.item grids. */
function gridCards(segment: string | undefined, sourceId: string): MediaItem[] {
  const out: MediaItem[] = [];
  const seen = new Set<string>();
  for (const chunk of String(segment ?? "").split('class="item').slice(1)) {
    const slug = slugFromWatch(watchHref(chunk));
    if (!slug || seen.has(slug)) continue;
    const title =
      /class="(?:name|title)[^"]*d-title"[^>]*>\s*([^<]+?)\s*</.exec(chunk)?.[1] ??
      /class="name"[^>]*>\s*([^<]+?)\s*</.exec(chunk)?.[1] ??
      /data-jp="([^"]+)"/.exec(chunk)?.[1];
    if (!title) continue;
    seen.add(slug);
    out.push(card(slug, title, poster(chunk), sourceId));
  }
  return out;
}

export function parseHome(html: string, sourceId: string): HomeSection[] {
  const parts = sections(html);
  const rows: HomeSection[] = [];
  const spot = spotlight(parts.hotest ?? html, sourceId);
  if (spot.length) rows.push({ title: "Spotlight", items: spot });
  const top = gridCards(parts["top-anime"], sourceId);
  if (top.length) rows.push({ title: "Top Anime", items: top });
  const recent = gridCards(parts["recent-update"], sourceId);
  if (recent.length) rows.push({ title: "Recently Updated", id: "recently-updated", items: recent });
  return rows;
}

/** og:title is marketing ("Watch X Anime Online Free"); only a fallback for the <h1>. */
function cleanTitle(og: string | undefined): string {
  return String(og ?? "")
    .replace(/\s*[|-]\s*Anikoto.*$/i, "")
    .replace(/^Watch\s+/i, "")
    .replace(/^Anime\s+/i, "")
    .replace(/\s+Anime\s+Online.*$/i, "")
    .replace(/\s+Watch\s+Online.*$/i, "")
    .replace(/\s+Online\s+(with|free)\b.*$/i, "")
    .trim();
}

function genres(html: string): string[] {
  const out: string[] = [];
  const link = /href="[^"]*\/genre\/[^"]*"[^>]*>([^<]+)</g;
  let m: RegExpExecArray | null;
  while ((m = link.exec(html)) !== null && out.length < 8) {
    const value = text(m[1]);
    if (value) out.push(value);
  }
  return out;
}

export function parseDetail(html: string, slug: string, sourceId: string): { detail: MediaDetail; animeId: string | null } {
  const title = text(/<h1[^>]*class="[^"]*d-title[^"]*"[^>]*>([^<]+)<\/h1>/.exec(html)?.[1]) || cleanTitle(/og:title"\s+content="([^"]+)"/.exec(html)?.[1]) || slug;
  const detail: MediaDetail = {
    id: slug,
    title,
    url: slug,
    cover: /og:image"\s+content="([^"]+)"/.exec(html)?.[1] ?? null,
    description: text(/class="synopsis[^"]*"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1]),
    status: "unknown",
    genres: genres(html),
    studios: [],
    type: "anime",
    sourceId,
    episodes: [],
    year: year(html),
    malId: null,
    subCount: 0,
    dubCount: 0,
  };
  return { detail, animeId: /data-id="(\d+)"/.exec(html)?.[1] ?? null };
}

/** The ajax routes wrap their payload in { status, result }: an HTML string or an object. */
export function ajaxResult(body: string): unknown {
  try {
    return (JSON.parse(body || "null") as { result?: unknown } | null)?.result ?? null;
  } catch {
    return null;
  }
}

export function parseEpisodes(listHtml: string, category: Category): { episodes: Episode[]; sub: number; dub: number; malId: number | null } {
  const episodes: Episode[] = [];
  let sub = 0;
  let dub = 0;
  let mal: string | null = null;
  const anchor = /<a\b([^>]*\bdata-id="\d+"[^>]*)>/g;
  let m: RegExpExecArray | null;
  while ((m = anchor.exec(listHtml)) !== null) {
    const attrs = m[1];
    const serverIds = /data-ids="([^"]+)"/.exec(attrs)?.[1];
    if (!serverIds) continue; // no servers: not playable
    const number = parseInt(/data-num="(\d+)"/.exec(attrs)?.[1] ?? "0", 10);
    const hasSub = /data-sub="(\d+)"/.exec(attrs)?.[1] === "1";
    const hasDub = /data-dub="(\d+)"/.exec(attrs)?.[1] === "1";
    if (!hasSub && !hasDub) continue;
    // The mapper is keyed per episode: data-slug is the episode number it wants. All three or none.
    const epMal = /data-mal="(\d+)"/.exec(attrs)?.[1];
    const epSlug = /data-slug="([^"]+)"/.exec(attrs)?.[1];
    const epTs = /data-timestamp="(\d+)"/.exec(attrs)?.[1];
    const token = epMal && epSlug && epTs ? `${epMal}/${encodeURIComponent(epSlug)}/${epTs}` : null;
    mal ??= epMal ?? null;
    if (hasSub) sub++;
    if (hasDub) dub++;
    const initial: Category = (category === "dub" && hasDub) || (category === "sub" && !hasSub && hasDub) ? "dub" : "sub";
    const title = /title="([^"]+)"/.exec(attrs)?.[1];
    episodes.push({ id: `${category}:${number}`, number, title: title ? text(title) : `Episode ${number}`, url: episodeUrl(initial, serverIds, hasSub, hasDub, number, token) });
  }
  return { episodes, sub, dub, malId: mal ? parseInt(mal, 10) : null };
}

export interface Server {
  type: string;
  linkId: string;
  name: string;
}

export function parseServers(html: string): Server[] {
  const servers: Server[] = [];
  const group = /data-type="(\w+)"([\s\S]*?)(?=data-type="|$)/g;
  let g: RegExpExecArray | null;
  while ((g = group.exec(html)) !== null) {
    const link = /data-link-id="([^"]+)"[^>]*>([^<]*)</g;
    let l: RegExpExecArray | null;
    while ((l = link.exec(g[2])) !== null) servers.push({ type: g[1], linkId: l[1], name: (l[2] || "").trim() });
  }
  return servers;
}

/** VidPlay first; Vidstream/HD (MegaPlay) work again through the `enc` decrypt. */
export function serverRank(name: string): number {
  const n = name.toLowerCase();
  if (n.includes("vidplay")) return 0;
  if (n.includes("vidstream")) return 1;
  if (n.includes("hd")) return 2;
  if (n.includes("vidcloud")) return 3;
  return 5;
}

/** Mapper entries: { <server name>: { sub: { url }, dub: { url } }, status }. Each url is a link id. */
export function mapperServers(json: unknown, category: Category): Server[] {
  const out: Server[] = [];
  for (const [name, entry] of Object.entries((json ?? {}) as Record<string, unknown>)) {
    if (name === "status" || !entry || typeof entry !== "object") continue;
    const bucket = (entry as Record<string, { url?: unknown } | undefined>)[category];
    if (bucket?.url) out.push({ type: category, linkId: String(bucket.url), name });
  }
  return out;
}
