// Port of src/en/hunlightcomics @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class HunlightComics extends Madara {
  readonly name = "Hunlight Comics";
  readonly lang = "en";
  readonly baseUrl = "https://hunlightcomics.com";

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }
}

export default defineExtension([new HunlightComics()]);
