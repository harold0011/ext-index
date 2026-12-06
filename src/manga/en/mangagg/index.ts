// Port of src/en/mangagg @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
// Not ported: the manual imageFromElement attr-chain + "starts with http" guard upstream uses to
// work around Jsoup's abs: failing on leading whitespace — this SDK's own abs: already retries
// with the trimmed value for exactly that case (see docs/ARCHITECTURE.md's Node-harness table),
// so the base imageFromElement already does what this override exists for.
import { defineExtension } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class MangaGG extends Madara {
  readonly name = "MangaGG";
  readonly lang = "en";
  readonly baseUrl = "https://mangagg.com";

  protected override get mangaSubString() {
    return "comic";
  }

  protected override get chapterMode() {
    return ChapterMode.MangaAjaxPaginated;
  }

  protected override get chapterDateFormat() {
    return "MM/dd/yyyy";
  }
}

export default defineExtension([new MangaGG()]);
