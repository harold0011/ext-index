// Port of src/en/topmanhua @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension, type ClientBuilder } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

class TopManhua extends Madara {
  readonly name = "Top Manhua";
  readonly lang = "en";
  readonly baseUrl = "https://mangatop.org";

  protected override get chapterMode() {
    return ChapterMode.MangaAjaxPaginated;
  }

  protected override get chapterDateFormat() {
    return "MM/dd/yy";
  }

  protected override configureClient(builder: ClientBuilder): void {
    builder.rateLimit(2, 1000, (url) => !url.encodedPath.startsWith("/wp-content/uploads/"));
  }

  // The website does not flag the content.
  protected override get filterNonMangaItems() {
    return false;
  }

  protected override get mangaSubString() {
    return "series";
  }
}

export default defineExtension([new TopManhua()]);
