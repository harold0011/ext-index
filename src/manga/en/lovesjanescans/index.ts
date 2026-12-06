// Port of src/en/lovesjanescans @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class LovesjaneScans extends Madara {
  readonly name = "Lovesjane Scans";
  readonly lang = "en";
  readonly baseUrl = "https://lovesjane.site";

  protected override get chapterMode() {
    return ChapterMode.MangaAjaxPaginated;
  }
}

export default defineExtension([new LovesjaneScans()]);
