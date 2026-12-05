// Port of src/es/cerberusseries @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";


// Common overrides: mangaUrlDirectory, datePattern, hasProjectPage, pageSelector, seriesDescriptionSelector.
class CerberusSeries extends MangaThemesia {
  readonly name = "Cerberus Series";
  readonly lang = "es";
  readonly baseUrl = "https://legionscans.com/wp";
  override readonly versionId = 2;

}

export default defineExtension([new CerberusSeries()]);
