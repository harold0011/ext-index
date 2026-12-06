// Port of src/en/cocomic @ 75042c1e (theme: sdk/themes/madara). Method names follow the original.
import { base64Decode, type ClientBuilder, defineExtension, type Document, substringAfter, toHttpUrl } from "@sdk";
import { ChapterMode, Madara } from "@sdk/themes/madara";

// The series and reader pages carry the post id only in the base64 `var manga` script.
const MANGA_ID_REGEX = /"manga_id":"(\d+)"/;

class Cocomic extends Madara {
  readonly name = "Cocomic";
  readonly lang = "en";
  readonly baseUrl = "https://cocomic.co";

  // Reader images under the server's `/www/wwwroot` path are on either the site or the `cdn2`
  // host, and the site answers a 404 for whichever one a given image isn't on. Upstream retries
  // on the other host from a response interceptor, which this SDK does not have: `getImageRequest`
  // only picks the request (url, headers) before the fetch, and the host that actually downloads
  // the image never reports the result back for a retry (see "What the contract does not carry" /
  // "OkHttp interceptors" in docs/ARCHITECTURE.md). Probing each image with an extra request first
  // would double every image fetch for no benefit on the common case, so this fallback is not
  // ported; `/wp-content/uploads/` and non-wwwroot images (the common case) are unaffected.
  protected override configureClient(builder: ClientBuilder): void {
    builder.rateLimit(
      1,
      2000,
      (url) =>
        url.host === toHttpUrl(this.baseUrl).host &&
        !url.encodedPath.startsWith("/wp-content/uploads/") &&
        !url.encodedPath.startsWith("/www/wwwroot/"),
    );
  }

  protected override get mangaDetailsSelectorTitle() {
    return "h1.asura-series-title";
  }

  protected override get mangaDetailsSelectorAuthor() {
    return ".asura-chip-author .author-name-text";
  }

  protected override get mangaDetailsSelectorArtist() {
    return ".asura-chip:has(.chip-label:containsOwn(Artist)) .chip-val";
  }

  protected override get mangaDetailsSelectorStatus() {
    return ".asura-badge-status";
  }

  protected override get mangaDetailsSelectorDescription() {
    return ".asura-synopsis-content";
  }

  protected override get mangaDetailsSelectorThumbnail() {
    return "img.asura-poster-img";
  }

  protected override get mangaDetailsSelectorGenre() {
    return "a.asura-genre-tag";
  }

  protected override get altNameSelector() {
    return "p.asura-series-alt-title";
  }

  protected override get seriesTypeSelector() {
    return ".asura-hero-badge-type";
  }

  protected override get updatingRegex() {
    return /^(?:Updating|TBA)$/i;
  }

  protected override mangaId(document: Document): string | null {
    const src = document.selectFirst("script#wp-manga-js-extra[src^=data:text/javascript;base64,]")?.attr("src");
    if (!src) return null;
    const decoded = base64Decode(substringAfter(src, ","));
    if (!decoded) return null;
    return MANGA_ID_REGEX.exec(decoded)?.[1] ?? null;
  }

  protected override get chapterMode() {
    return ChapterMode.MangaAjax;
  }

  protected override chapterListSelector() {
    return "li.wp-manga-chapter:not(.premium)";
  }

  protected override get pageListParseSelector() {
    return "div.asura-stream-images img";
  }
}

export default defineExtension([new Cocomic()]);
