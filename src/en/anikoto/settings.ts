// AniKoto settings. Port of Spyou/zangetsu-providers providers/anikoto.js v1.0.9 (MIT, (c) Spyou).
import type { SettingDef } from "@sdk/media";

/** The site moved from anikototv.to to anikototv.bz in November 2026; the setting covers the next move. */
export const DEFAULT_BASE_URL = "https://anikototv.bz";

export function settings(): SettingDef[] {
  return [{ key: "baseUrl", label: `Site address (default ${DEFAULT_BASE_URL})`, type: "text", default: "" }];
}
