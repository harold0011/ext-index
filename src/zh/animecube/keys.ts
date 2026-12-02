// AnimeCube's rotating token: the per-season `v=` the sources API wants. Port of Spyou/zangetsu-providers providers/animecube.js v1.0.5 (MIT, (c) Spyou).
//
// There is no static key: the token rotates and is read from the plaintext versions map
// (/api/anime-sources-versions → { bySeason: { <slug>: { <primaryTabId>: { <seasonId>: token } } } }).

export interface VersionsMap {
  bySeason?: Record<string, Record<string, Record<string, string> | undefined> | undefined>;
}

export function seasonToken(versions: VersionsMap | null, slug: string, seasonId: string): { primaryTabId: string; token: string } | null {
  const bySlug = versions?.bySeason?.[slug] ?? {};
  for (const [primaryTabId, seasons] of Object.entries(bySlug)) {
    const token = seasons?.[seasonId];
    if (token) return { primaryTabId, token };
  }
  return null;
}
