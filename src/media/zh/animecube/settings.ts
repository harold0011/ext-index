// AnimeCube settings. Port of Spyou/zangetsu-providers providers/animecube.js v1.0.5 (MIT, (c) Spyou).
import type { SettingDef } from "@sdk/media";

export const DEFAULT_BASE_URL = "https://animecube.live";

export function settings(): SettingDef[] {
  return [{ key: "baseUrl", label: `Site address (default ${DEFAULT_BASE_URL})`, type: "text", default: "" }];
}
