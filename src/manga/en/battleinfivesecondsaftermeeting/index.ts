// Port of src/en/battleinfivesecondsaftermeeting @ 75042c1e (theme: sdk/themes/madara). Method names
// follow the original. mangaPath is not threaded into parseChapterList/getChapterUrl here the way
// upstream does: the host contract carries chapter urls as paths already (see madara-base.ts's own
// "Differences from upstream" note), and this override never needed mangaPath for anything beyond
// upstream's own method signature.
import { defineExtension, type Document, removeSuffix, SChapter, substringAfterLast, toHttpUrl } from "@sdk";
import { Madara } from "@sdk/themes/madara";

class BattleIn5SecondsAfterMeeting extends Madara {
  readonly name = "Battle In 5 Seconds After Meeting";
  readonly lang = "en";
  readonly baseUrl = "https://www.deatte5.com";
  override readonly supportsLatest = false;

  protected override get mangaDetailsSelectorTitle() {
    return "h1";
  }

  protected override get mangaDetailsSelectorAuthor() {
    return "h5:contains(Author) + h4 a";
  }

  protected override get mangaDetailsSelectorArtist() {
    return "h5:contains(Artist) + h4 a";
  }

  protected override get mangaDetailsSelectorDescription() {
    return ".synopsis p";
  }

  protected override get mangaDetailsSelectorThumbnail() {
    return ".cover_managa img";
  }

  protected override get mangaDetailsSelectorStatus() {
    return "h5:contains(Status) + h4";
  }

  protected override get mangaDetailsSelectorTag() {
    return "h5:contains(Tag) + h4 a";
  }

  protected override get seriesTypeSelector() {
    return "h5:contains(Type) + h4";
  }

  protected override get altNameSelector() {
    return "h5:contains(Alternative) + h4";
  }

  protected override parseChapterList(document: Document): SChapter[] {
    const dates = new Map<string, number>();
    for (const element of document.select(".chapter-item")) {
      const href = element.expectFirst("a").attr("abs:href");
      dates.set(href, this.parseChapterDate(element.selectFirst(".post-on")?.text() ?? null));
    }
    const chapters: SChapter[] = [];
    for (const element of document.select(".main-chapter")) {
      const href = element.selectFirst("a")?.attr("abs:href");
      if (!href) continue;
      const slug = substringAfterLast(removeSuffix(toHttpUrl(href).encodedPath, "/"), "/");
      if (!slug) continue;
      const chapter = SChapter.create();
      chapter.url = slug;
      chapter.name = element.expectFirst(".chapter-content").text().replace(/^Battle in 5 Seconds After Meeting, /, "");
      chapter.date_upload = dates.get(href) ?? 0;
      chapters.push(chapter);
    }
    return chapters;
  }

  override getChapterUrl(chapter: SChapter): string {
    if (chapter.url.includes("/")) throw new Error("Refresh the chapter list.");
    return `${this.baseUrl}/manga/${chapter.url}/`;
  }
}

export default defineExtension([new BattleIn5SecondsAfterMeeting()]);
