// AnimeCube parsing: the RSC payload, the sitemap and episode slugs. Port of Spyou/zangetsu-providers providers/animecube.js v1.0.5 (MIT, (c) Spyou).
import type { Episode, MediaDetail, MediaItem } from "@sdk/media";
import { episodeUrl } from "./api.js";

/** The page data from the self.__next_f.push([1,"…"]) chunks, joined and lightly unescaped. */
export function rsc(html: string): string {
  const parts: string[] = [];
  const chunk = /self\.__next_f\.push\(\[1,"((?:\\.|[^"\\])*)"\]\)/g;
  let m: RegExpExecArray | null;
  while ((m = chunk.exec(html)) !== null) parts.push(m[1]);
  return parts
    .join("")
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\\//g, "/")
    .replace(/\\n/g, "\n")
    .replace(/\\"/g, '"')
    .replace(/\\\\/g, "\\");
}

function field(object: string, key: string): string | null {
  return new RegExp(`"${key}":"((?:\\\\.|[^"\\\\])*)"`).exec(object)?.[1] ?? null;
}

export const titleFromSlug = (slug: string) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export interface Card extends MediaItem {
  rating: number;
  updatedAt: string;
}

/** Anime objects ({slug, title, coverImage, …}) hold only strings and arrays, so a flat match is safe. */
export function cards(payload: string, sourceId: string): Card[] {
  const out: Card[] = [];
  const seen = new Set<string>();
  const object = /\{[^{}]*?"slug":"[a-z0-9-]+"[^{}]*?\}/g;
  let m: RegExpExecArray | null;
  while ((m = object.exec(payload)) !== null) {
    const o = m[0];
    const slug = field(o, "slug");
    if (!slug || seen.has(slug) || !/coverImage|title/.test(o)) continue;
    seen.add(slug);
    const genres = (/"genres":\[([^\]]*)\]/.exec(o)?.[1].match(/"([^"]+)"/g) ?? []).map((g) => g.replace(/"/g, ""));
    const year = field(o, "year");
    out.push({
      id: slug,
      title: field(o, "title") ?? titleFromSlug(slug),
      cover: field(o, "coverImage"),
      url: slug,
      type: "anime",
      sourceId,
      genres,
      year: year ? parseInt(year, 10) : null,
      rating: parseFloat(/"rating":\s*([0-9.]+)/.exec(o)?.[1] ?? "0") || 0,
      updatedAt: /"(?:lastEpisodeAddedAt|latestEpisodePublishedAt|updatedAt)":"([^"]+)"/.exec(o)?.[1] ?? "",
    });
  }
  return out;
}

/** Every /anime/<slug> in the sitemap, once. */
export function sitemapSlugs(xml: string): string[] {
  return [...new Set([...xml.matchAll(/\/anime\/([a-z0-9-]+)/g)].map((m) => m[1]))];
}

/** Substring match of every query word against the slugs (the site has no search API). */
export function matchSlugs(slugs: string[], query: string): string[] {
  const words = query.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  if (!words.length) return [];
  return slugs.filter((slug) => words.every((word) => slug.replace(/-/g, " ").includes(word))).slice(0, 30);
}

/** <slug>-tab-<T>-ep-<N> slugs, ordered by (tab, episode) and numbered from 1. */
export function episodes(payload: string, slug: string): Episode[] {
  const escaped = slug.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`"(${escaped}-tab-(\\d+)-ep-(\\d+))"`, "g");
  const found = new Map<string, { epSlug: string; tab: number; ep: number }>();
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(payload)) !== null) if (!found.has(m[1])) found.set(m[1], { epSlug: m[1], tab: parseInt(m[2], 10), ep: parseInt(m[3], 10) });
  return [...found.values()]
    .sort((a, b) => a.tab - b.tab || a.ep - b.ep)
    .map((episode, index) => ({ id: episode.epSlug, number: index + 1, title: `Episode ${index + 1}`, url: episodeUrl(slug, episode.epSlug) }));
}

export function detail(html: string, slug: string, sourceId: string): MediaDetail {
  const payload = rsc(html);
  const card = cards(payload, sourceId).find((candidate) => candidate.id === slug);
  const list = episodes(payload, slug);
  return {
    id: slug,
    title: card?.title ?? titleFromSlug(slug),
    englishTitle: null,
    cover: card?.cover ?? null,
    url: slug,
    description: "Donghua (Chinese animation), subtitled.",
    status: "unknown",
    genres: card?.genres ?? [],
    studios: [],
    type: "anime",
    sourceId,
    year: card?.year ?? null,
    malId: null,
    episodes: list,
    subCount: list.length,
    dubCount: 0,
  };
}
