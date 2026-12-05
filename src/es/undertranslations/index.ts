// Port of src/es/undertranslations @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";


// Common overrides: mangaUrlDirectory, datePattern, hasProjectPage, pageSelector, seriesDescriptionSelector.
class UnderTranslations extends MangaThemesia {
  readonly name = "UnderTranslations";
  readonly lang = "es";
  readonly baseUrl = "https://undertranslations.com";
}

export default defineExtension([new UnderTranslations()]);
