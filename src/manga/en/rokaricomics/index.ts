// Port of src/en/rokaricomics @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the original.
import { type Document, defineExtension, Fetch, type FilterList, type HttpUrlBuilder, MangasPage, SManga, toHttpUrl } from "@sdk";
import { AuthorFilter, MangaThemesiaAlt, YearFilter } from "@sdk/themes/mangathemesia";

class RokariComics extends MangaThemesiaAlt {
  readonly name = "RokariComics";
  readonly lang = "en";
  readonly baseUrl = "https://rokaricomics.com";

  // Popular - Use homepage "Popular Today" section (first page only, no pagination)
  override async getPopularManga(_page: number): Promise<MangasPage> {
    const document = (await this.client.get(this.baseUrl, Fetch.DOCUMENT)).asJsoup();
    // Select manga from "Popular Today" section (first listupd on homepage)
    const mangas = this.parseHomepageSection(document, "Popular");
    return new MangasPage(mangas, false);
  }

  // Latest - Use homepage pagination which shows latest updates
  override async getLatestUpdates(page: number): Promise<MangasPage> {
    const url = page === 1 ? this.baseUrl : `${this.baseUrl}/page/${page}/`;
    const document = (await this.client.get(url, Fetch.DOCUMENT)).asJsoup();
    return this.latestUpdatesParse(document);
  }

  private latestUpdatesParse(document: Document): MangasPage {
    // Select manga from "Latest Update" section (second listupd on homepage)
    const mangas = this.parseHomepageSection(document, "Latest");
    const hasNextPage = document.selectFirst("div.hpage .r, div.pagination .next") !== null;
    return new MangasPage(mangas, hasNextPage);
  }

  private parseHomepageSection(document: Document, headingContains: string): SManga[] {
    return document.select(`.bixbox:has(h2:contains(${headingContains})) .bs .bsx`).map((element) => {
      const manga = SManga.create();
      const link = element.select("a").first();
      if (link) {
        manga.setUrlWithoutDomain(link.attr("href"));
        manga.title = link.attr("title");
      }
      const img = element.select("img").first();
      manga.thumbnail_url = img ? this.imgAttr(img) : null;
      return manga;
    });
  }

  // Site changed from /manga/ directory to using search page /?s=
  protected override searchMangaUrl(page: number, query: string, _filters: FilterList = []): HttpUrlBuilder {
    return toHttpUrl(this.baseUrl).newBuilder().addQueryParameter("s", query).addQueryParameter("page", String(page));
  }

  // Filter out chapters that have the coin cost indicator (paywalled chapters)
  // These chapters have a span with "text-gold" class containing the coin price
  protected override chapterListSelector(): string {
    return "#chapterlist li:has(div.chbox):has(div.eph-num):has(a[href]):not(:has(.text-gold))";
  }

  override getFilterList(): FilterList {
    return super.getFilterList().filter((filter) => !(filter instanceof AuthorFilter) && !(filter instanceof YearFilter));
  }
}

export default defineExtension([new RokariComics()]);
