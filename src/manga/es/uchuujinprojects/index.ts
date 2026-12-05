// Port of src/es/uchuujinprojects @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";


// Common overrides: mangaUrlDirectory, datePattern, hasProjectPage, pageSelector, seriesDescriptionSelector.
class UchuujinProjects extends MangaThemesia {
  readonly name = "Uchuujin Projects";
  readonly lang = "es";
  readonly baseUrl = "https://uchuujinmangas.com";

  protected override get datePattern(): string {
    return "d 'de' MMMM 'de' yyyy";
  }

  protected override get hasProjectPage(): boolean {
    return true;
  }
}

export default defineExtension([new UchuujinProjects()]);
