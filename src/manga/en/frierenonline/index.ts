// Port of src/en/frierenonline @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
// Not ported: supportsFilterFetching/supportsRelatedMangas (both false upstream) — this SDK has no
// such flags; getFilterList is always synchronous and related manga is never called (see
// docs/ARCHITECTURE.md's host-contract table), so there's nothing to disable.
import { defineExtension, type FilterList, type SChapter, toHttpUrl } from "@sdk";
import { Madara } from "@sdk/themes/madara";

class FrierenOnline extends Madara {
  readonly name = "Frieren Online";
  readonly lang = "en";
  readonly baseUrl = "https://www.frieren.online";
  override readonly supportsLatest = false;

  override getFilterList(): FilterList {
    return [];
  }

  protected override get mangaDetailsSelectorTitle() {
    return ".about h1";
  }

  protected override get mangaDetailsSelectorAuthor() {
    return "h5:contains(Author) + h4";
  }

  protected override get mangaDetailsSelectorArtist() {
    return "h5:contains(Artist) + h4";
  }

  protected override get mangaDetailsSelectorStatus() {
    return "h5:contains(Status) + h4";
  }

  protected override get mangaDetailsSelectorDescription() {
    return ".synopsis";
  }

  protected override get mangaDetailsSelectorThumbnail() {
    return ".cover_managa img";
  }

  protected override get mangaDetailsSelectorGenre() {
    return ".tags a[rel=tag]";
  }

  protected override chapterListSelector() {
    return "li.m-chapter";
  }

  protected override get chapterUrlSelector() {
    return "a:has(.chapter-content)";
  }

  // Prepend /manga since mangaPath becomes / due to redirection.
  override getChapterUrl(chapter: SChapter): string {
    const url = toHttpUrl(super.getChapterUrl(chapter));
    return `${url.scheme}://${url.host}/manga${url.encodedPath}`;
  }
}

export default defineExtension([new FrierenOnline()]);
