// AnimeKai media source. Port of yuzono/anime-extensions src/en/kotokai v2 (Apache-2.0, (c) Yuzono contributors).
import { defineMediaExtension } from "@sdk/media";
import { AnikotoSibling } from "../anikoto/sibling.js";

export default defineMediaExtension(new AnikotoSibling({
  id: "kotokai",
  name: "AnimeKai (Unoriginal)",
  defaultBaseUrl: "https://animekaitv.to",
  mirrors: ["https://animekaitv.to", "https://anikaitv.to", "https://animekai.se", "https://anikai.se"],
}));
