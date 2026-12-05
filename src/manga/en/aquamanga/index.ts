// Port of src/en/aquamanga @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
//
// AquaManga.kt's `fetchFilterData` returns a `JsonElement` holding `List<Pair<name, genre>>`,
// which upstream's generic `KeiSource.getFilterList(data)` hook decodes. The SDK's theme port has
// no such hook: `MadaraBase` instead keeps a typed `FilterDataCache<GenreRoute[]>` under
// `filterData`/`fetchFilterData()`. Since AquaManga's genre data is a different shape (name, query
// value pairs, not genre archive routes), it gets its own cache (`genreFilterData`) and fetch
// method (`fetchGenreFilterData`) instead of overriding the base's.
import { defineExtension, Fetch, type FilterList, FilterDataCache, firstInstanceOrNull, MangasPage, substringAfter, toHttpUrl, ValueSelect } from "@sdk";
import { MadaraNoAjax } from "@sdk/themes/madara";

class OrderByFilter extends ValueSelect {}
class SingleGenreSelectFilter extends ValueSelect {}

class AquaManga extends MadaraNoAjax {
  readonly name = "Aqua Manga";
  readonly lang = "en";
  readonly baseUrl = "https://aquamanga.io";

  protected override get supportsPostId() {
    return false;
  }

  protected override archiveSelector(): string {
    return ".aqua-manga-card";
  }

  protected override get archiveUrlSelector(): string {
    return ".aqua-manga-card__title a";
  }

  protected override nextPageSelector(): string {
    return "a.next";
  }

  protected override get searchQueryParameter(): string {
    return "search";
  }

  protected override get filterGenresSelector(): string {
    return "div.aqua-genre-pills";
  }

  protected override get orderByFilterOptions(): [string, string][] {
    return [
      [this.intl.get("order_by_filter_latest"), "latest"],
      [this.intl.get("order_by_filter_rating"), "views"],
      [this.intl.get("order_by_filter_new"), "new-manga"],
      [this.intl.get("order_by_filter_az"), "alphabet"],
    ];
  }

  private readonly genreFilterData = new FilterDataCache<[string, string][]>(this, () => this.fetchGenreFilterData());

  private async fetchGenreFilterData(): Promise<[string, string][]> {
    const document = (await this.client.get(`${this.baseUrl}/${this.mangaSubString}/`, Fetch.DOCUMENT)).asJsoup();
    const seen = new Set<string>();
    const genres: [string, string][] = [];
    for (const element of document.selectFirst(this.filterGenresSelector)?.select("a.aqua-filter-pill") ?? []) {
      const href = element.attr("href").trim();
      if (!href) continue;
      const genre = substringAfter(href, "genre=", "");
      const name = element.text();
      if (seen.has(genre)) continue;
      seen.add(genre);
      genres.push([name, genre]);
    }
    return genres;
  }

  override getFilterList(): FilterList {
    const genres = this.genreFilterData.read() ?? [];
    const filters: FilterList = [new OrderByFilter(this.intl.get("order_by_filter_title"), this.orderByFilterOptions, "views")];
    // Status filter returns randomized result, don't add it unless they fixed it.
    if (genres.length > 0) filters.push(new SingleGenreSelectFilter(this.intl.get("genre_filter_title"), genres, ""));
    return filters;
  }

  override async getSearchMangaList(page: number, query: string, filters: FilterList): Promise<MangasPage> {
    const builder = toHttpUrl(this.baseUrl).newBuilder();
    builder.addPathSegment(this.mangaSubString);
    builder.addPathSegment("");
    if (page > 1) builder.addPathSegments(`page/${page}/`);
    const order = firstInstanceOrNull(filters, OrderByFilter)?.selectedValue();
    if (order) builder.addQueryParameter(this.orderQueryParameter, order);
    const genre = firstInstanceOrNull(filters, SingleGenreSelectFilter)?.selectedValue();
    if (genre) builder.addQueryParameter("genre", genre);
    if (query.trim()) builder.addQueryParameter(this.searchQueryParameter, query);
    const document = (await this.client.get(builder.build(), Fetch.DOCUMENT)).asJsoup();
    return new MangasPage(this.parseArchive(document), document.selectFirst(this.nextPageSelector()) !== null);
  }

  protected override get mangaDetailsSelectorTitle(): string {
    return ".aqua-series-info__title";
  }

  protected override get mangaDetailsSelectorThumbnail(): string {
    return ".aqua-series-cover__img";
  }

  protected override get mangaDetailsSelectorDescription(): string {
    return ".aqua-series-synopsis";
  }

  protected override get mangaDetailsSelectorStatus(): string {
    return ".aqua-sp-status";
  }

  protected override get mangaDetailsSelectorGenre(): string {
    return ".aqua-series-genre-pill";
  }

  protected override get mangaDetailsSelectorAuthor(): string {
    return ".aqua-sp-fact a[href*=/manga-author/]";
  }

  protected override get mangaDetailsSelectorArtist(): string {
    return ".aqua-sp-fact a[href*=/manga-artist/]";
  }

  protected override get seriesTypeSelector(): string {
    return ".aqua-sp-tag";
  }

  protected override chapterListSelector(): string {
    return ".aqua-ch-item";
  }

  protected override get chapterUrlSelector(): string {
    return "a";
  }

  protected override get chapterNameSelector(): string {
    return ".aqua-ch-item__name";
  }

  protected override get chapterDateSelector(): string {
    return ".aqua-ch-item__time";
  }
}

export default defineExtension([new AquaManga()]);
