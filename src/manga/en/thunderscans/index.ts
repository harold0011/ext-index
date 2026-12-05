// Port of src/en/thunderscans @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension, type Element, type PreferenceScreen, SChapter, SManga } from "@sdk";
import { MangaThemesiaAlt, MangaThemesiaPaidChapterHelper } from "@sdk/themes/mangathemesia";

class ThunderScans extends MangaThemesiaAlt {
  readonly name = "Thunder Scans";
  readonly lang = "en";
  readonly baseUrl = "https://en-thunderscans.com";

  protected override get mangaUrlDirectory() {
    return "/comics";
  }

  private readonly paidChapterHelper = new MangaThemesiaPaidChapterHelper();

  protected override searchMangaFromElement(element: Element): SManga {
    const manga = super.searchMangaFromElement(element);
    const title = element.selectFirst(".bigor .tt, h3 a")?.text();
    manga.title = title && title !== "" ? title : element.expectFirst("a").attr("title");
    return manga;
  }

  override setupPreferenceScreen(screen: PreferenceScreen): void {
    super.setupPreferenceScreen(screen);
    this.paidChapterHelper.addHidePaidChaptersPreferenceToScreen(screen, this.intl);
  }

  protected override chapterListSelector(): string {
    return this.paidChapterHelper.getChapterListSelectorBasedOnHidePaidChaptersPref(super.chapterListSelector(), this.preferences);
  }

  protected override chapterFromElement(element: Element): SChapter {
    const chapter = super.chapterFromElement(element);
    if (!chapter.url) {
      chapter.url = `#locked-${element.expectFirst("a").attr("data-id")}`;
      chapter.name = `🔒 ${chapter.name}`;
    }
    return chapter;
  }
}

export default defineExtension([new ThunderScans()]);
