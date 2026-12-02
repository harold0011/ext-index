// HiAnime parsing: HTML → cards, detail, episodes and servers (regex over the markup, as upstream). Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
import { type Episode, type MediaDetail, type MediaItem, prelude } from "@sdk/media";
import { type Category, episodeUrl } from "./api.js";

export function text(html: string | undefined | null): string {
  return prelude().htmlText(String(html ?? "").replace(/<[^>]*>/g, "")).trim();
}

const year = (value: string | null) => /(19|20)\d{2}/.exec(String(value ?? ""))?.[0] ?? null;

/** The last path segment ending in the anime id (dan-da-dan-86); genre links have no id. */
function slugOf(chunk: string): string | null {
  return /href="[^"]*\/(?:watch\/)?([a-z0-9][a-z0-9-]*-\d+)(?:\?[^"]*)?"/i.exec(chunk)?.[1] ?? null;
}

export const animeIdOf = (slug: string) => /-(\d+)$/.exec(slug)?.[1] ?? null;

/** Sub/dub badge counts; the badge's <i> has a digit in its class, so tags go first. */
function tick(chunk: string, name: string): number {
  const badge = new RegExp(`tick-${name}"[^>]*>([\\s\\S]*?)<\\/div>`).exec(chunk);
  const n = badge?.[1].replace(/<[^>]*>/g, "").match(/\d+/);
  return n ? parseInt(n[0], 10) : 0;
}

/**
 * Grid (flw-item), spotlight (deslide-item) and trending (item) cards all carry a film-poster-img
 * whose alt is the title, plus a slug link. Each run also ends at the enclosing section, or the
 * last card would read its badges off the sidebar.
 */
export function parseCards(segment: string, sourceId: string): MediaItem[] {
  const out: MediaItem[] = [];
  const seen = new Set<string>();
  const chunks = String(segment).split(/class="(?:flw-item|deslide-item|item)[\s"]|<\/section|<footer/);
  for (const chunk of chunks.slice(1)) {
    const img = /<img\b[^>]*film-poster-img[^>]*>/i.exec(chunk)?.[0];
    const slug = slugOf(chunk);
    if (!img || !slug || seen.has(slug)) continue;
    const title = /alt="([^"]+?)(?:\s+Poster)?"/i.exec(img)?.[1] ?? /title="([^"]+)"/.exec(chunk)?.[1];
    if (!title) continue;
    seen.add(slug);
    out.push({
      id: slug,
      title: text(title),
      englishTitle: text(title),
      cover: /src="([^"]+)"/i.exec(img)?.[1] ?? null,
      url: slug,
      type: "anime",
      sourceId,
      subCount: tick(chunk, "sub"),
      dubCount: tick(chunk, "dub"),
    });
  }
  return out;
}

/** Results only: the Top 10 sidebar uses the same card markup. One page, no pagination. */
export function parseSearch(html: string, sourceId: string): MediaItem[] {
  const start = html.indexOf("film_list-wrap");
  if (start < 0) return [];
  const end = html.indexOf("</section", start);
  return parseCards(html.substring(start, end < 0 ? html.length : end), sourceId);
}

const HOME_ROWS = new Set(["Trending", "Latest Episode", "New On HiAnime", "Top Upcoming"]);

/** Rows are sliced from one <h2 class="cat-heading"> to the next; the spotlight sits above the first. */
export function parseHome(html: string, sourceId: string): { title: string; items: MediaItem[] }[] {
  const marks: { name: string; at: number }[] = [];
  const heading = /<h2 class="cat-heading[^"]*">\s*([^<]+?)\s*<\/h2>/g;
  let match: RegExpExecArray | null;
  while ((match = heading.exec(html)) !== null) marks.push({ name: match[1], at: match.index });
  const rows: { title: string; items: MediaItem[] }[] = [];
  const spotlight = parseCards(marks.length ? html.substring(0, marks[0].at) : "", sourceId);
  if (spotlight.length) rows.push({ title: "Spotlight", items: spotlight });
  marks.forEach((mark, index) => {
    if (!HOME_ROWS.has(mark.name)) return;
    const items = parseCards(html.substring(mark.at, index + 1 < marks.length ? marks[index + 1].at : html.length), sourceId);
    if (items.length) rows.push({ title: mark.name, items });
  });
  return rows;
}

function info(html: string, label: string): string | null {
  const m = new RegExp(`item-head">${label}:<\\/span>\\s*<span class="name">([\\s\\S]*?)<\\/span>`).exec(html);
  return m ? text(m[1]) : null;
}

/** Anchor texts of one sidebar row, bounded to that row (the page also has an all-genres widget). */
function infoList(html: string, label: string, cap: number): string[] {
  const block = new RegExp(`item-head">${label}:<\\/span>([\\s\\S]*?)<\\/div>`).exec(html);
  if (!block) return [];
  const out: string[] = [];
  const anchor = /<a\b[^>]*>\s*([^<]+?)\s*</g;
  let m: RegExpExecArray | null;
  while ((m = anchor.exec(block[1])) !== null && out.length < cap) {
    const value = text(m[1]);
    if (value && !out.includes(value)) out.push(value);
  }
  return out;
}

/** The detail page without episodes; `animeId` is what the episode list is keyed by. */
export function parseDetail(html: string, slug: string, sourceId: string): { detail: MediaDetail; animeId: string | null } {
  const stats = /class="film-stats"([\s\S]{0,1500})/.exec(html)?.[1] ?? "";
  const title = text(/<h2[^>]*class="[^"]*film-name[^"]*"[^>]*>([\s\S]*?)<\/h2>/.exec(html)?.[1]) || slug;
  const detail: MediaDetail = {
    id: slug,
    title,
    englishTitle: title,
    url: slug,
    cover: /class="anisc-poster"[\s\S]{0,400}?<img[^>]+src="([^"]+)"/.exec(html)?.[1] ?? null,
    description: text(/class="film-description[^"]*"[\s\S]{0,200}?<div class="text">([\s\S]*?)<\/div>/.exec(html)?.[1]),
    status: info(html, "Status") ?? "unknown",
    genres: infoList(html, "Genres", 8),
    studios: infoList(html, "Studios", 4),
    type: "anime",
    sourceId,
    episodes: [],
    year: year(info(html, "Aired")),
    malId: null,
    subCount: tick(stats, "sub"),
    dubCount: tick(stats, "dub"),
  };
  return { detail, animeId: /data-animeid="(\d+)"/.exec(html)?.[1] ?? animeIdOf(slug) };
}

/** Every episode at once (the EPS 001-100 dropdown only pages what is already there). */
export function parseEpisodes(listHtml: string, category: Category): { episodes: Episode[]; firstId: string | null } {
  const episodes: Episode[] = [];
  let firstId: string | null = null;
  const anchor = /<a\b([^>]*\bep-item\b[^>]*)>/g;
  let m: RegExpExecArray | null;
  while ((m = anchor.exec(listHtml)) !== null) {
    const attrs = m[1];
    const id = /data-id="(\d+)"/.exec(attrs)?.[1];
    if (!id) continue;
    firstId ??= id;
    const number = parseInt(/data-number="(\d+)"/.exec(attrs)?.[1] ?? String(episodes.length + 1), 10);
    const title = /title="([^"]*)"/.exec(attrs)?.[1];
    episodes.push({ id: `${category}:${number}`, number, title: title ? text(title) : `Episode ${number}`, url: episodeUrl(category, id, number) });
  }
  return { episodes, firstId };
}

/** Both ajax routes answer { status, html }. */
export function ajaxHtml(body: string): string {
  try {
    const json = JSON.parse(body || "null") as { html?: unknown } | null;
    return typeof json?.html === "string" ? json.html : "";
  } catch {
    return "";
  }
}

export function decodeHash(hash: string): string {
  try {
    return String.fromCharCode(...prelude().base64ToBytes(hash));
  } catch {
    return "";
  }
}

export interface Server {
  type: string;
  name: string;
  url: string;
}

export function parseServers(html: string): Server[] {
  const out: Server[] = [];
  const row = /data-type="(\w+)"[\s\S]{0,200}?data-server-name="([^"]+)"[\s\S]{0,200}?data-hash="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = row.exec(html)) !== null) {
    const url = decodeHash(m[3]);
    if (url) out.push({ type: m[1], name: m[2], url });
  }
  return out;
}

/** The Zoko embed URL is /stream/mal/<malId>/<ep>/, so one server list gives the MAL id. */
export function malIdFromServers(html: string): number | null {
  const hash = /data-hash="([^"]+)"/g;
  let m: RegExpExecArray | null;
  while ((m = hash.exec(html)) !== null) {
    const hit = /\/mal\/(\d+)\//.exec(decodeHash(m[1]));
    if (hit) return parseInt(hit[1], 10);
  }
  return null;
}

/**
 * VidPlay first (one request cheaper than Zoko, stable CDN), Zoko next. MegaPlay-backed names
 * trail: they answer, but only with an encrypted `enc`, so they cost requests for nothing.
 */
export function serverRank(name: string): number {
  const n = name.toLowerCase();
  if (n.includes("vidplay")) return 0;
  if (n.includes("zoko")) return 1;
  if (n.includes("vidstream")) return 2;
  if (n.includes("hd")) return 3;
  return 5;
}
