// Port of src/en/tritiniascans @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class TritiniaScans extends Madara {
  readonly name = "TritiniaScans";
  readonly lang = "en";
  readonly baseUrl = "https://tritinia.org";

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }
}

export default defineExtension([new TritiniaScans()]);
