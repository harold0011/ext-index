// AniWave media source. Port of yuzono/anime-extensions src/en/aniwave v4 (Apache-2.0, (c) Yuzono contributors).
import { defineMediaExtension } from "@sdk/media";
import { AnikotoSibling } from "../anikoto/sibling.js";

export default defineMediaExtension(new AnikotoSibling({
  id: "aniwave",
  name: "AniWave (Unoriginal)",
  defaultBaseUrl: "https://animewave.to",
  mirrors: ["https://animewave.to", "https://aniwave.cz"],
}));
