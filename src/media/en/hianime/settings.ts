// HiAnime settings. Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).
import type { SettingDef } from "@sdk/media";

/** The site moved from hianime.at to hianime.fm in November 2026; the setting covers the next move. */
export const DEFAULT_BASE_URL = "https://hianime.fm";

export function settings(): SettingDef[] {
  return [{ key: "baseUrl", label: `Site address (default ${DEFAULT_BASE_URL})`, type: "text", default: "" }];
}
