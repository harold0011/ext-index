// AnimeCube requests: URLs and headers, no network. Port of Spyou/zangetsu-providers providers/animecube.js v1.0.5 (MIT, (c) Spyou).
//
// A Next.js App Router site: listings come from the server-rendered RSC payload, search from the
// sitemap, and episode streams from a plaintext JSON API
// (/api/anime/<slug>/episode/<epSlug>/sources) returning {platform, videoId, privateId} for
// Dailymotion (the main host) or Rumble. Chinese audio with subtitles only; no dub.

export const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36";

export const sitemapUrl = (site: string) => `${site}/sitemap.xml`;
export const animeUrl = (site: string, slug: string) => `${site}/anime/${encodeURIComponent(slug)}`;
export const animeReferer = (site: string, slug: string) => `${site}/anime/${slug}`;
export const versionsUrl = (site: string) => `${site}/api/anime-sources-versions`;

export function sourcesUrl(site: string, slug: string, epSlug: string, token: string, primaryTabId: string, seasonId: string): string {
  return `${site}/api/anime/${slug}/episode/${epSlug}/sources?v=${encodeURIComponent(token)}&primaryTabId=${encodeURIComponent(primaryTabId)}&seasonId=${encodeURIComponent(seasonId)}`;
}

/** animecube://<slug>|<slug>-tab-<T>-ep-<N> */
export const episodeUrl = (slug: string, epSlug: string) => `animecube://${slug}|${epSlug}`;

export function parseEpisodeUrl(url: string): { slug: string; epSlug: string; seasonId: string } {
  const raw = String(url).replace("animecube://", "");
  const cut = raw.indexOf("|");
  if (cut < 0) throw new Error("AnimeCube: bad episode url");
  const epSlug = raw.slice(cut + 1);
  const tab = /-tab-(\d+)-ep-(\d+)/.exec(epSlug);
  if (!tab) throw new Error("AnimeCube: bad episode slug");
  return { slug: raw.slice(0, cut), epSlug, seasonId: `tab-${tab[1]}` };
}

export const pageHeaders = (referer: string) => ({ "User-Agent": UA, Referer: referer });
