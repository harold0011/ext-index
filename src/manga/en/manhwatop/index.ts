// Port of src/en/manhwatop @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class Manhwatop extends Madara {
  readonly name = "Manhwatop";
  readonly lang = "en";
  readonly baseUrl = "https://manhwatop.com";

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }

  // The website does not flag the content.
  protected override get filterNonMangaItems() {
    return false;
  }
}

export default defineExtension([new Manhwatop()]);
