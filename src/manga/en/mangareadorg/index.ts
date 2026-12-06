// Port of src/en/mangareadorg @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class MangaReadOrg extends Madara {
  readonly name = "MangaRead.org";
  readonly lang = "en";
  readonly baseUrl = "https://www.mangaread.org";

  protected override get chapterDateFormat() {
    return "dd.MM.yyy";
  }

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }
}

export default defineExtension([new MangaReadOrg()]);
