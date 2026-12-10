# Adding a novel or whole-book source

Novel sources use Yorin's LNReader-compatible CommonJS plugin contract. They are published through
`novels.json`, separately from manga's `index.json` and anime's `media.json`.

## Layout

```text
src/novel/<lang>/<name>/
  novel.json
  index.ts
```

`novel.json` provides the stable `id`, display name, full language name, semantic version and public
site placeholder. Never change a published ID: Yorin derives library identity from it.

The plugin default-exports an instance implementing `popularNovels`, `searchNovels`, `parseNovel`
and `parseChapter`. A download-only catalog returns `chapters: []` and may implement Yorin's optional:

```ts
getBookFiles(path): Promise<Array<{
  url: string;
  format: "epub" | "pdf";
  name?: string;
  size?: number;
  headers?: Record<string, string>;
}>>
```

Return metadata only. Yorin validates the result and streams the file natively. Never download or
Base64-encode an EPUB/PDF inside JavaScript.

When a candidate is an HTML waiting page rather than the file, the shared adapters also expose
`resolveBookFile(candidate, novelPath)`. Set **Waiting-page download link selector** to the CSS selector
for the final anchor and **Waiting-page delay in seconds** when the page only exposes it after a server-side
wait. The resolver fetches the page again after at most 50 seconds, returns the final URL, and sets the
waiting page as its `Referer`; Yorin still performs the actual download natively. Anna-style waiting pages
have built-in selectors and default to a 15-second retry. Resolution uses `fetchApi` so a waiting page that
deliberately responds with HTML and HTTP 403/503 can still expose its link; an actual browser-check page has no
matching link and continues through Yorin's normal challenge flow.

Z-style and Libgen-style adapters also re-fetch the book page inside `resolveBookFile()` and extract a fresh
`/dl/` or keyed `get.php` link immediately before every native download. These addresses are intentionally not
cached: the site may expire them between opening the file sheet and pressing Download.

## Configurable adapters

The three bundled adapters intentionally contain no live catalog domain. Install the novel repository,
open the source settings, and enter the authorized site's origin in **Base URL**. The default search path is:

```text
/search?q={query}&page={page}
```

Change it in settings when the site uses a different route. `{query}` is URL-encoded and `{page}` is numeric.

- **Configurable Anna-Style Catalog** parses `/md5/` result cards, `main-inner` details and
  `/slow_download/` links whose EPUB/PDF format is declared in the book metadata.
- **Configurable Libgen-Style Catalog** parses result tables, `ads.php?md5=` details and `get.php` files.
- **Configurable Z-Style Catalog** parses `z-bookcard` results, `/book/` details and `/dl/` files.
If a private site differs, add selectors to the relevant shape without committing the private URL or fixtures.

### Changing a published name or default URL

Each source's display name appears in two files and must stay identical:

- `src/novel/en/configurableanna/novel.json` and its sibling `index.ts`
- `src/novel/en/configurablezlibrary/novel.json` and its sibling `index.ts`
- `src/novel/en/configurablelibgen/novel.json` and its sibling `index.ts`

Change `name`, but do not change the published `id`. The repository/declared site is the `site` value in that
source's `novel.json`. The runtime fallback used when the Base URL setting is empty is `PLACEHOLDER_SITE` in
`src/novel/shared.ts`; it intentionally remains `https://example.invalid`. A private URL should normally stay in
Yorin's per-source Base URL setting rather than being committed.

## Build and test

```sh
npm run build:novels
npm run test:unit
```

For an authorized private deployment, launch the local visual tester:

```sh
npm run novel:tester
```

Open `http://127.0.0.1:4178`, choose the matching adapter, and enter the Base URL, search template and
query. The tester runs the compiled plugin and displays its search covers, parsed details and whole-book file
metadata. It binds only to localhost and does not save the entered URL, cookies or responses.

If the site returns a browser check to the Node tester, enable **Use pasted HTML**. Complete the check manually
in a normal browser or the app, paste the resulting search page source, and run the search. Then replace the text
with the selected book's detail page source before clicking its result. This tests parsing without attempting to
bypass the site's check or moving browser cookies into the tester.

Fixture tests load the compiled CommonJS bundles with the same supported module names and replay synthetic
table, card, detail, EPUB and PDF metadata. CI never contacts a configured site.
