// Port of src/en/violetscans @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension } from "@sdk";
import { MangaThemesia } from "@sdk/themes/mangathemesia";

class VioletScans extends MangaThemesia {
  readonly name = "Violet Scans";
  readonly lang = "en";
  readonly baseUrl = "https://violetmanga.com";
  override readonly id = "9079184529211162476";

  protected override get mangaUrlDirectory(): string {
    return "/comics";
  }

  protected override searchMangaSelector(): string {
    return ".utao .uta .imgu, .listupd .bs .bsx:not(:has(.novelabel)), .listo .bs .bsx:not(:has(.novelabel))";
  }

  protected override chapterListSelector(): string {
    return "#chapterlist li:not(:has(svg))";
  }

  protected override get seriesAltNameSelector(): string {
    return ".alternative .desktop-titles";
  }
}

export default defineExtension([new VioletScans()]);
