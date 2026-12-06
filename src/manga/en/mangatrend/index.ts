// Port of src/en/mangatrend @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";


// Common overrides: mangaUrlDirectory, datePattern, hasProjectPage, pageSelector, seriesDescriptionSelector. MangaThemesiaAlt is for sites whose manga URLs rotate a random numeric prefix.
class MangaTrend extends MangaThemesia {
  readonly name = "Manga Trend";
  readonly lang = "en";
  readonly baseUrl = "https://mangatrend.org";
}

export default defineExtension([new MangaTrend()]);
