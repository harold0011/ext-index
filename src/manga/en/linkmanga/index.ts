// Port of src/en/linkmanga @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { defineExtension } from "@sdk";
import { Madara } from "@sdk/themes/madara";


// Common overrides: chapterMode (ChapterMode.MangaAjax, AdminAjax, …), mangaSubString, chapterDateFormat, selectors such as mangaDetailsSelectorDescription.
class LinkManga extends Madara {
  readonly name = "LinkManga";
  readonly lang = "en";
  readonly baseUrl = "https://linkmanga.com";
}

export default defineExtension([new LinkManga()]);
