// Port of src/en/akazascans @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";


// Common overrides: mangaUrlDirectory, datePattern, hasProjectPage, pageSelector, seriesDescriptionSelector. MangaThemesiaAlt is for sites whose manga URLs rotate a random numeric prefix.
class AkazaScans extends MangaThemesia {
  readonly name = "Akaza Scans";
  readonly lang = "en";
  readonly baseUrl = "https://akazascans.org";
}

export default defineExtension([new AkazaScans()]);
