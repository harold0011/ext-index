// Port of src/es/rakuentranslations @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";


// Common overrides: mangaUrlDirectory, datePattern, hasProjectPage, pageSelector, seriesDescriptionSelector.
class RakuenTranslations extends MangaThemesia {
  readonly name = "Rakuen Translations";
  readonly lang = "es";
  readonly baseUrl = "https://rakuentranslations.com";
  override readonly versionId = 2;
}

export default defineExtension([new RakuenTranslations()]);
