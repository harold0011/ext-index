// Episode thumbnails from Kitsu, keyed by MAL id (the site has none). Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
//
// Best-effort and quick: getEpisodes is on the playback path, so pages are fetched three at a
// time (all at once trips Kitsu's rate limit and drops a third of them), with short timeouts.
import type { MediaClient } from "@sdk/media";
import { UA } from "./api.js";

const HEADERS = { Accept: "application/vnd.api+json", "User-Agent": UA };

interface KitsuMappings {
  included?: { type?: string; id?: string }[];
}

interface KitsuEpisodes {
  data?: { attributes?: { number?: number | null; thumbnail?: { original?: string } | null } }[];
}

/** Episode number → thumbnail URL; {} on any failure. */
export async function kitsuStills(client: MediaClient, malId: number | null, episodeCount: number): Promise<Record<number, string>> {
  if (!malId) return {};
  const mapping = await client.json<KitsuMappings>(
    `https://kitsu.io/api/edge/mappings?filter%5BexternalSite%5D=myanimelist/anime&filter%5BexternalId%5D=${encodeURIComponent(malId)}&include=item`,
    { headers: HEADERS, timeoutMs: 8000 },
  );
  const kitsuId = mapping?.included?.find((item) => item?.type === "anime")?.id;
  if (!kitsuId) return {};
  const pages = Math.min(9, Math.max(1, Math.ceil((episodeCount || 20) / 20)));
  const stills: Record<number, string> = {};
  for (let start = 0; start < pages; start += 3) {
    const batch = [];
    for (let page = start; page < Math.min(start + 3, pages); page++) {
      batch.push(
        client.json<KitsuEpisodes>(`https://kitsu.io/api/edge/anime/${kitsuId}/episodes?page%5Blimit%5D=20&page%5Boffset%5D=${page * 20}`, {
          headers: HEADERS,
          timeoutMs: 8000,
        }),
      );
    }
    for (const result of await Promise.all(batch)) {
      for (const episode of result?.data ?? []) {
        const number = episode.attributes?.number;
        const thumbnail = episode.attributes?.thumbnail?.original;
        if (number !== null && number !== undefined && thumbnail) stills[number] = thumbnail;
      }
    }
  }
  return stills;
}
