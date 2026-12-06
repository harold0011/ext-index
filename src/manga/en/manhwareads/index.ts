// Port of src/en/manhwareads @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class ManhwaReads extends Madara {
  readonly name = "Manhwa Reads";
  readonly lang = "en";
  readonly baseUrl = "https://manhwareads.com";

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }
}

export default defineExtension([new ManhwaReads()]);
