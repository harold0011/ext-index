// AniKoto: subtitle timing skew between the sub and dub packs, from MegaPlay's markers. Port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).

export interface SkipMarkers {
  intro?: { start?: number; end?: number };
  outro?: { start?: number; end?: number };
}

/**
 * Seconds to shift subtitles after `afterSeconds`. intro.end is preferred: the post-OP length
 * matches across packs, while averaging with outro.start over-corrects when ED tails differ.
 * Implausible values (under 5 s or over 45 s) are dropped.
 */
export function packSkew(playing: SkipMarkers | null, sibling: SkipMarkers | null): { seconds: number; afterSeconds: number } | null {
  if (!playing || !sibling) return null;
  let skew: number | null = null;
  let after: number | null = null;
  if (typeof playing.intro?.end === "number" && typeof sibling.intro?.end === "number") {
    skew = playing.intro.end - sibling.intro.end;
    after = sibling.intro.end;
  } else if (typeof playing.outro?.start === "number" && typeof sibling.outro?.start === "number") {
    skew = playing.outro.start - sibling.outro.start;
    if (typeof sibling.intro?.end === "number") after = sibling.intro.end;
  }
  if (skew === null || Math.abs(skew) < 5 || Math.abs(skew) > 45) return null;
  return { seconds: skew, afterSeconds: after ?? 0 };
}
