// Port of src/en/kissmangain @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension, type Element } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class KissmangaIn extends Madara {
  readonly name = "Kissmanga.in";
  readonly lang = "en";
  readonly baseUrl = "https://kissmanga.in";

  protected override get mangaSubString() {
    return "kissmanga";
  }

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }

  protected override imageFromElement(element: Element): string | null {
    return super.imageFromElement(element)?.trim() ?? null;
  }
}

export default defineExtension([new KissmangaIn()]);
