// Port of src/en/kaliscanorg @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class KaliScanOrgUnoriginal extends Madara {
  readonly name = "KaliScan.org (unoriginal)";
  readonly lang = "en";
  readonly baseUrl = "https://kaliscan.org";

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }
}

export default defineExtension([new KaliScanOrgUnoriginal()]);
