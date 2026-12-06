// Port of src/en/galaxydegenscans @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class GalaxyDegenScans extends Madara {
  readonly name = "GalaxyDegenScans";
  readonly lang = "en";
  readonly baseUrl = "https://gdscans.com";

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }
}

export default defineExtension([new GalaxyDegenScans()]);
