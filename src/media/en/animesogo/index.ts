// AnimeSogo media source. Port of yuzono/anime-extensions src/en/animesogo v2 (Apache-2.0, (c) Yuzono contributors).
import { defineMediaExtension } from "@sdk/media";
import { AnikotoSibling } from "../anikoto/sibling.js";

export default defineMediaExtension(new AnikotoSibling({
  id: "animesogo",
  name: "AnimeSogo",
  defaultBaseUrl: "https://animesogo.to",
  mirrors: ["https://animesogo.to"],
}));
