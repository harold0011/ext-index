// Anichi media source. Port of yuzono/anime-extensions src/en/anichi v2 (Apache-2.0, (c) Yuzono contributors).
import { defineMediaExtension } from "@sdk/media";
import { AnikotoSibling } from "../anikoto/sibling.js";

export default defineMediaExtension(new AnikotoSibling({
  id: "anichi",
  name: "Anichi",
  defaultBaseUrl: "https://anichi.cz",
  mirrors: ["https://anichi.cz", "https://anichi.to"],
  watchPath: "anime",
}));
