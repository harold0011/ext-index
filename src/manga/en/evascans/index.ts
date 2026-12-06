// Port of src/en/evascans @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { defineExtension, type Element, type PreferenceScreen, SChapter } from "@sdk";
import { MangaThemesia, MangaThemesiaPaidChapterHelper } from "@sdk/themes/mangathemesia";

class EvaScans extends MangaThemesia {
  readonly name = "Eva Scans";
  readonly lang = "en";
  readonly baseUrl = "https://evascans.net";

  protected override get mangaUrlDirectory() {
    return "/series";
  }

  protected override get seriesAltNameSelector() {
    return ".desktop-titles";
  }

  private readonly paidChapterHelper = new MangaThemesiaPaidChapterHelper(undefined, "a[data-bs-target], a[data-coin], .locked-badge");

  protected override chapterListSelector(): string {
    return this.paidChapterHelper.getChapterListSelectorBasedOnHidePaidChaptersPref(super.chapterListSelector(), this.preferences);
  }

  protected override chapterFromElement(element: Element): SChapter {
    const chapter = super.chapterFromElement(element);
    const a = element.selectFirst("a");
    const isLocked = (a?.hasAttr("data-bs-target") ?? false) || (a?.hasAttr("data-coin") ?? false) || element.selectFirst(".locked-badge") !== null;

    if (isLocked) {
      chapter.name = `🔒 ${chapter.name}`;
      if (!chapter.url) {
        const id = a?.attr("data-id");
        if (id && id.trim()) chapter.setUrlWithoutDomain(`/?p=${id}`);
      }
    }
    return chapter;
  }

  override setupPreferenceScreen(screen: PreferenceScreen): void {
    this.paidChapterHelper.addHidePaidChaptersPreferenceToScreen(screen, this.intl);
  }
}

export default defineExtension([new EvaScans()]);
