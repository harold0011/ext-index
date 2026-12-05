// Port of src/es/anzmanga @ 75042c1e (theme: sdk/themes/mmrcms). Method names follow the original.
import { defineExtension, type Document, Page } from "@sdk";
import { MMRCMS } from "@sdk/themes/mmrcms";


// Common overrides: itemPath, dateFormat, fetchFilterOptions, supportsAdvancedSearch, detailsTitleSelector.
class AnzManga extends MMRCMS {
  readonly name = "AnzManga";
  readonly lang = "es";
  readonly baseUrl = "https://www.anzmanga25.com";

  protected override get supportsAdvancedSearch(): boolean {
    return false;
  }

  protected override pageListParse(document: Document): Page[] {
    return super.pageListParse(document).map((page) => {
      const id = page.imageUrl && /drive\.google\.com\/(?:uc\?(?:.*&)?id=|file\/d\/|open\?id=)([A-Za-z0-9_-]{10,})/.exec(page.imageUrl)?.[1];
      return id ? new Page(page.index, `https://lh3.googleusercontent.com/d/${id}`) : page;
    });
  }
}

export default defineExtension([new AnzManga()]);
