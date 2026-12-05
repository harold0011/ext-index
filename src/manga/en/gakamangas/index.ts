// Port of src/en/gakamangas @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class GakaMangas extends Madara {
  readonly name = "GakaMangas";
  readonly lang = "en";
  readonly baseUrl = "https://gakamangas.com";

  protected override get filterNonMangaItems() {
    return false;
  }

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }
}

export default defineExtension([new GakaMangas()]);
