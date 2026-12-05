// Port of src/en/rizzcomic @ 75042c1e (theme: sdk/themes/mangathemesia). Method names follow the
// original. Not ported: the configureClient header interceptor and the "For WebView" random
// X-Requested-With — both exist to scrub a header Android's OkHttp/WebView stack adds to every
// request; the host's fetch never adds it, so there is nothing to scrub. The two API endpoints
// still send the real "X-Requested-With: XMLHttpRequest" they need to be treated as AJAX.
import { defineExtension, Fetch, FormBody, Header, type FilterList, type PreferenceScreen, MangasPage, type Response, SManga, type SMangaUpdate } from "@sdk";
import { MangaThemesiaAlt } from "@sdk/themes/mangathemesia";
import { GENRES, GenreFilter, isFormBodyFilter, SORT_LATEST, SORT_POPULAR, SortFilter, StatusFilter, TypeFilter } from "./filters";

interface Comic {
  title: string;
  id: string;
  image_url?: string | null;
  long_description?: string | null;
  status?: string | null;
  type?: string | null;
  artist?: string | null;
  author?: string | null;
  serialization?: string | null;
  genre_id?: string | null;
}

const GENRE_NAME_BY_ID = new Map(GENRES.map(([name, id]) => [id, name]));

const SLUG_CLEANUP_REGEX = /[^a-z0-9]+/g;
const TRIM_DASH_REGEX = /^-+|-+$/g;

function slugFor(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replaceAll("-", " ")
    .replaceAll("'s", "s")
    .replaceAll("'", "")
    .replace(SLUG_CLEANUP_REGEX, "-")
    .replaceAll("-ll-", "ll-")
    .replace(TRIM_DASH_REGEX, "");
}

class RizzComic extends MangaThemesiaAlt {
  readonly name = "Rizz Comic";
  readonly lang = "en";
  readonly baseUrl = "https://rizzfables.com";
  override readonly versionId = 4;

  protected override get mangaUrlDirectory() {
    return "/series";
  }

  protected override get datePattern() {
    return "dd MMM yyyy";
  }

  protected override get pageSelector() {
    return "div#readerarea > img";
  }

  protected override get slugRegex() {
    return /^(r\d+-)/;
  }

  // Don't allow disabling the random-part setting: RizzComic needs it every time.
  override setupPreferenceScreen(_screen: PreferenceScreen): void {}

  private get apiHeaders(): Record<string, string> {
    return { ...this.headers, "X-Requested-With": "XMLHttpRequest" };
  }

  override getPopularManga(page: number): Promise<MangasPage> {
    return this.getSearchMangaList(page, "", SORT_POPULAR);
  }

  override getLatestUpdates(page: number): Promise<MangasPage> {
    return this.getSearchMangaList(page, "", SORT_LATEST);
  }

  override async getSearchMangaList(page: number, query: string, filters: FilterList): Promise<MangasPage> {
    let response: Response;
    if (query.trim()) {
      const form = new FormBody().add("search_value", query.trim()).build();
      response = await this.client.post(`${this.baseUrl}/Index/live_search`, form, { headers: this.apiHeaders, fetch: Fetch.XHR });
    } else {
      const form = new FormBody();
      for (const filter of filters) if (isFormBodyFilter(filter)) filter.addFormParameter(form);
      response = await this.client.post(`${this.baseUrl}/Index/filter_series`, form.build(), { headers: this.apiHeaders, fetch: Fetch.XHR });
    }
    return this.parseSearchManga(response);
  }

  override getFilterList(): FilterList {
    return [new Header("Filters don't work with text search"), new SortFilter(), new StatusFilter(), new TypeFilter(), new GenreFilter()];
  }

  private parseSearchManga(response: Response): MangasPage {
    const result = response.parseAs<Comic[]>();
    const mangas = result.map((comic) => {
      const manga = SManga.create();
      const slug = slugFor(comic.title);
      manga.url = `${this.mangaUrlDirectory}/${slug}/#${comic.id}`;
      manga.title = comic.title;
      manga.description = comic.long_description ?? null;
      manga.author = [comic.author, comic.serialization].filter((part): part is string => !!part).join(", ") || null;
      manga.artist = comic.artist ?? null;
      manga.status = this.parseStatus(comic.status ?? null);
      manga.thumbnail_url = comic.image_url ? `${this.baseUrl}/assets/images/${comic.image_url}` : null;
      const genreIds = comic.genre_id?.split(",").map((id) => id.trim()) ?? [];
      const genreNames = genreIds.map((id) => GENRE_NAME_BY_ID.get(id)).filter((genreName): genreName is string => !!genreName);
      const type = comic.type ? comic.type.charAt(0).toUpperCase() + comic.type.slice(1) : null;
      manga.genre = [type, ...genreNames].filter((part): part is string => !!part).join(", ") || null;
      manga.initialized = true;
      return manga;
    });
    return new MangasPage(mangas, false);
  }

  override async fetchMangaUpdate(manga: SManga): Promise<SMangaUpdate> {
    const update = await super.fetchMangaUpdate(manga);
    update.manga.description = manga.description;
    return update;
  }
}

export default defineExtension([new RizzComic()]);
