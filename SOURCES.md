# Source catalog

Current inventory: **51 manga extensions**, **11 published media sources**, **7 novel sources**, and **1 unpublished
broken media experiment** (70 packages total). The tables below are the canonical human-readable inventory; the
generated `dist/index.json`, `dist/media.json` and `dist/novels.json` remain the publishing authority.

Manga extensions here were ported by hand from
[keiyoushi/extensions-source](https://github.com/keiyoushi/extensions-source). The commit column is
the upstream commit the port was taken from (also in each `extension.json`, and in
`sdk/themes/<theme>/theme.json` for themes). See which ports are behind upstream with:

```sh
npm run upstream            # all ports, with the commits since and a compare link
npm run status              # versions, commits, themes and test counts
```

Port the changes, bump `versionCode` (`npm run bump -- <ext>`), and update the commit here and in
`extension.json`. The steps are in [docs/ADDING-A-SOURCE.md](docs/ADDING-A-SOURCE.md#updating-an-existing-source).
"Fixture tests" run in Node (`npm test`) and in the app's conformance tests.

## Themes

| Theme | Upstream | Commit | Example |
|---|---|---|---|
| `sdk/themes/madara` | `lib-multisrc/madara` | `1b7f0378a1` | `en.mangasushi` |
| `sdk/themes/mangathemesia` | `lib-multisrc/mangathemesia` | `92906c0382` | `en.asterscans` |
| `sdk/themes/mmrcms` | `lib-multisrc/mmrcms` | `44249edaab` | `en.readcomicsonline` |

## Manga extensions (51 published)

| Extension | Package | Upstream path | Theme / libs | Commit | Status |
|---|---|---|---|---|---|
| Mangahere | `en.mangahere` | `src/en/mangahere` | — | `92906c0382` | ported, fixture + live tests |
| Weeb Central | `en.weebcentral` | `src/en/weebcentral` | — | `92906c0382` | ported, fixture + live tests |
| MangaDex | `all.mangadex` | `src/all/mangadex` | `lib:i18n` | `d9420cd1` | ported (62 languages, source IDs equal upstream's), fixture + live tests, unit tests for filters, settings and the MD@Home refresh; no login, no MD@Home reports (upstream has none); works and stays as is — upstream's `48c302ab7b` is a near-total rewrite (DTOs/filters consolidated, an author filter, a 3-way title-preference setting, the custom-User-Agent setting dropped), reviewed and intentionally not ported; revisit only if this port actually breaks |
| Read Comics Online | `en.readcomicsonline` | `src/en/readcomicsonline` | `lib-multisrc/mmrcms` (`sdk/themes/mmrcms`) | `d9420cd1` | ported, no fixtures (site behind a Cloudflare check; a 2026 web archive copy has an older layout); live test in the app only |
| Comick (Unoriginal) | `all.comicklive` | `src/all/comicklive` | — | `92906c0382` | ported, fixture + live tests; stateful pagination now rejects a page requested before page 1 |
| Atsumaru | `en.atsumaru` | `src/en/atsumaru` | — | `d9420cd1` | ported, fixture + live tests; works and stays as is — upstream's `9068def024` rewrites search (separate 18+ browse vs. search-adult settings, max-chapters filter, multi-year filter, random sort) and chapter-limit/promo-page retry handling, reviewed and intentionally not ported; revisit only if this port actually breaks |
| Asura Scans | `en.asurascans` | `src/en/asurascans` | — | `92906c0382` | ported, fixture + live tests; tile unscrambling via `getImageTransform` |
| Kagane | `all.kagane` | `src/all/kagane` | — | `92906c0382` | ported (18 languages), fixtures built from upstream's DTOs (API behind a Cloudflare check); live tests need the check solved |
| MangaFire | `all.mangafire` | `src/all/mangafire` | — | `de6282d728` | ported (7 languages), fixture + live tests; chapter numbering now always trusts the site's own number (no more regex-guessed numbers from the chapter title); genre list includes demographics; VRF signing verified against a JVM run of upstream's code; automatic shape-captcha solving runs upstream's OpenCV.js solver in the host WebView but has never run against a live captcha (otherwise "Open in WebView") |
| Comix | `en.comix` | `src/en/comix` | — | `d9420cd1` | ported; details have fixture + live tests; browse, chapter list and reader run upstream's page scripts in the host WebView (checked in desktop Chrome, not in the app; no tests); no native taps or request blocking; grid descrambling via `getImageTransform` (unit cases only); XOR-encoded images not supported; **behind**: upstream rewrote the site's whole challenge/key layer (`128f31037c` and others drop ~2600 lines of captcha/descrambling code for a new SecureKey/SiteKey scheme) — needs its own porting pass, not a mechanical sync |
| Mangasushi | `en.mangasushi` | `src/en/mangasushi` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests; theme example (MangaAjax chapters) |
| Aster Scans | `en.asterscans` | `src/en/asterscans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `d9420cd1` | ported, fixture + live tests; theme example |
| Manhua Plus | `en.manhuaplus` | `src/en/manhuaplus` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests; upstream's User-Agent swap for *.wordpress.com images is not needed (the apps send a browser's headers) |
| ManhuaHot | `en.manhuahot` | `src/en/manhuahot` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests |
| LHTranslation | `en.lhtranslation` | `src/en/lhtranslation` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported (versionId 2, as upstream), fixture + live tests; MangaAjax chapters |
| Manga Eclipse | `en.mangaeclipse` | `src/en/mangaeclipse` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests |
| Rackus | `en.rackus` | `src/en/rackus` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `d9420cd1` | ported (versionId 3, as upstream; upstream's package is `en.pmscans`), fixture + live tests |
| Madara Scans | `en.madarascans` | `src/en/madarascans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `d9420cd1` | ported, fixture + live tests; hides paid chapters by default (setting, `MangaThemesiaPaidChapterHelper`) |
| TritiniaScans | `en.tritiniascans` | `src/en/tritiniascans` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; MangaAjax chapters |
| Aqua Manga | `en.aquamanga` | `src/en/aquamanga` | `lib-multisrc/madara` (`sdk/themes/madara`, `MadaraNoAjax`) | `75042c1e` | ported, fixture + live tests; custom aqua-\* selectors, genre data fetched into its own cache (not the base theme's `GenreRoute[]` shape) |
| Thunder Scans | `en.thunderscans` | `src/en/thunderscans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`, `MangaThemesiaAlt`) | `75042c1e` | ported, fixture + live tests; first use of the new `MangaThemesiaAlt` (rotating-slug) base; locked chapters render with a 🔒 prefix and a `#locked-<id>` url instead of 404ing |
| Rizz Comic | `en.rizzcomic` | `src/en/rizzcomic` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`, `MangaThemesiaAlt`) | `75042c1e` | ported; browse/latest/search go through its own `live_search`/`filter_series` JSON API and have fixture + live tests; details/chapters (which need the site's own series page) are gated behind a redirect to an ad-link service that this sandbox's DNS can't resolve to verify — untested here, same caveat as a Cloudflare-gated source |
| GakaMangas | `en.gakamangas` | `src/en/gakamangas` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; includes non-manga items in the archive (`filterNonMangaItems = false`), MangaAjax chapters |
| S2Manga | `en.s2manga` | `src/en/s2manga` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; trims whitespace the site leaves around its image URLs |
| Manhuanext | `en.manhuanext` | `src/en/manhuanext` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; MangaAjax chapters; setting to show/hide premium chapters (default hidden) |
| LovesjaneScans | `en.lovesjanescans` | `src/en/lovesjanescans` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; paginated MangaAjax chapters |
| Kissmanga.in | `en.kissmangain` | `src/en/kissmangain` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; `mangaSubString = "kissmanga"`, MangaAjax chapters, trims whitespace from image URLs |
| KaliScan.org (unoriginal) | `en.kaliscanorg` | `src/en/kaliscanorg` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; MangaAjax chapters; adult content, nsfw flagged |
| Hunlight Comics | `en.hunlightcomics` | `src/en/hunlightcomics` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; MangaAjax chapters |
| Cocomic | `en.cocomic` | `src/en/cocomic` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; Asura-theme-style selectors, post id read from a base64-embedded script, MangaAjax chapters, rate limited; the site's own 404-to-cdn2 image fallback is not ported (no response-retry hook in the host contract, and the common case — `/wp-content/uploads/` — doesn't need it) |
| Manga Trend | `en.mangatrend` | `src/en/mangatrend` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + live tests; zero overrides needed |
| RokariComics | `en.rokaricomics` | `src/en/rokaricomics` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`, `MangaThemesiaAlt`) | `75042c1e` | ported, fixture + live tests; popular/latest scraped from the homepage's "Popular Today"/"Latest Update" sections (no pagination on popular), search via `/?s=`, excludes coin-locked chapters |
| Violet Scans | `en.violetscans` | `src/en/violetscans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + live tests; fixed source id (upstream's `pkgName` is `en.shojoscans`, a rebrand) |
| Eva Scans | `en.evascans` | `src/en/evascans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + live tests; paid-chapter helper with a site-specific locked-chapter selector; no locked chapters seen live to exercise the 🔒 path |
| Scythe Scans | `en.erosscans` | `src/en/erosscans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + live tests; fixed source id, rate limited |
| Manhwa Reads | `en.manhwareads` | `src/en/manhwareads` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; MangaAjax chapters |
| GalaxyDegenScans | `en.galaxydegenscans` | `src/en/galaxydegenscans` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; MangaAjax chapters |
| Gourmet Scans | `en.gourmetscans` | `src/en/gourmetscans` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture for popular/search only; details/chapters/pages are behind a Cloudflare check (same caveat as `en.readcomicsonline`), live test in the app only; `mangaSubString = "project"` |
| Manhwatop | `en.manhwatop` | `src/en/manhwatop` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, no fixtures — the site is behind a Cloudflare check from the first request; live test in the app only; does not flag non-manga items (`filterNonMangaItems = false`) |
| MangaGG | `en.mangagg` | `src/en/mangagg` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, no fixtures — Cloudflare-gated from the first ajax call; live test in the app only; `mangaSubString = "comic"`, paginated MangaAjax |
| Top Manhua | `en.topmanhua` | `src/en/topmanhua` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; paginated MangaAjax, rate limited, does not flag non-manga items |
| MangaRead.org | `en.mangareadorg` | `src/en/mangareadorg` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; MangaAjax chapters |
| LinkManga | `en.linkmanga` | `src/en/linkmanga` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; zero overrides needed (MangaPage chapters) |
| Akaza Scans | `en.akazascans` | `src/en/akazascans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + live tests; zero overrides needed |
| Battle In 5 Seconds After Meeting | `en.battleinfivesecondsaftermeeting` | `src/en/battleinfivesecondsaftermeeting` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; custom chapter-list parsing and chapter url scheme; the site's own `.chapter-item .post-on` date selector matches nothing live, same as upstream, so dates come through as unknown (0), not a porting bug |
| Frieren Online | `en.frierenonline` | `src/en/frierenonline` | `lib-multisrc/madara` (`sdk/themes/madara`) | `75042c1e` | ported, fixture + live tests; single-series site, no latest/filters; its details page redirects to `/`, so `parseDetails` now takes an optional `preserveUrl` (ported from upstream, previously dropped) to keep the manga's real url on update instead of adopting the redirect target; chapter urls get `/manga` re-prepended after the same redirect |
| AnzManga | `es.anzmanga` | `src/es/anzmanga` | `lib-multisrc/mmrcms` (`sdk/themes/mmrcms`) | `75042c1e` | ported, fixture + full live flow verified; Google Drive chapter images are rewritten to the reliable googleusercontent host |
| UnderTranslations | `es.undertranslations` | `src/es/undertranslations` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified |
| Cerberus Series | `es.cerberusseries` | `src/es/cerberusseries` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified; upstream base URL includes `/wp` |
| Rakuen Translations | `es.rakuentranslations` | `src/es/rakuentranslations` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified |
| Uchuujin Projects | `es.uchuujinprojects` | `src/es/uchuujinprojects` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified |

## Media sources (11 published, 1 unpublished)

Ports of [Spyou/zangetsu-providers](https://github.com/Spyou/zangetsu-providers) (MIT, (c) Spyou)
at commit `1e4e39d`, published in `media.json` (mediaApi 1). See
[docs/ADDING-A-MEDIA-SOURCE.md](docs/ADDING-A-MEDIA-SOURCE.md).
AniWave, AnimeKai, Anichi and AnimeSogo are ports of the Apache-2.0-licensed
[yuzono/anime-extensions](https://github.com/yuzono/anime-extensions) AniKoto theme family.
LuciferDonghua and DonghuaStream are the first ports of that repo's AnimeStream theme
(`lib-multisrc/animestream`, commit `959d81c`): the shared base and Dailymotion/Rumble/Ok.ru
extractors live in `src/media/en/luciferdonghua/` (`animestream.ts`, `extractors/`) and
DonghuaStream imports them, the same way the AniKoto family shares `anikoto/sibling.ts`.

| Source | Package | Upstream file | Version | Status |
|---|---|---|---|---|
| HiAnime | `en.hianime` | `providers/hianime.js` | 1.2.2 | ported; fixture, compat and live tests; site moved to hianime.fm (base-URL setting); streams from Zoko/VidPlay as HLS (TS segments, need the Referer), WebVTT subtitles |
| AniKoto | `en.anikoto` | `providers/anikoto.js` | 1.0.9 | ported; fixture, compat and live tests; site moved to anikototv.bz (base-URL setting); MegaPlay/VidWish `enc` decrypted through the host's native AES; HLS (TS segments, need the Referer), WebVTT subtitles in up to nine languages |
| Anichi | `en.anichi` | `src/en/anichi` | 2 | ported from yuzono/anime-extensions; supports the site's `/anime/` layout and mirrors; fixture and full live flow verified |
| AnimeSogo | `en.animesogo` | `src/en/animesogo` | 2 | ported from yuzono/anime-extensions; fixture and full live flow verified with One Piece |
| AnimeGG | `en.animegg` | `src/en/animegg` | 3 | standalone port from yuzono/anime-extensions; fixture and full live flow verified; sub and dub MP4 streams in four qualities |
| ArabAnime | `ar.arabanime` | `src/ar/arabanime` | 3 | standalone port from yuzono/anime-extensions; fixture and full live flow verified with Frieren; direct Arabic-subbed MP4 streams in multiple qualities |
| BeatZ Anime | `es.beatzanime` | `src/es/beatzanime` | 4 | standalone port from yuzono/anime-extensions; fixture and full live flow verified with Frieren; direct Spanish-subbed MKV files |
| AniWave (Unoriginal) | `en.aniwave` | `src/en/aniwave` | 4 | test port from yuzono/anime-extensions; shares the proven AniKoto-family parser and extractor; fixture and full live flow verified |
| AnimeKai (Unoriginal) | `en.kotokai` | `src/en/kotokai` | 2 | test port from yuzono/anime-extensions; shares the proven AniKoto-family parser and extractor; fixture and full live flow verified |
| LuciferDonghua | `en.luciferdonghua` | `src/en/luciferdonghua` | 21 | ported from yuzono/anime-extensions; first port of the AnimeStream theme (`animestream.ts`, shared with DonghuaStream); fixture and full live flow verified; Dailymotion/Rumble HLS and Ok.ru MP4 renditions; VidHide mirror not ported (packed-JS, one of four mirrors) |
| DonghuaStream | `en.donghuastream` | `src/en/donghuastream` | 25 | ported from yuzono/anime-extensions; shares LuciferDonghua's AnimeStream base; fixture and full live flow verified; Dailymotion/Rumble HLS and Ok.ru MP4 renditions; StreamPlay mirror not ported (packed-JS, one of four mirrors) |
| AnimeCube | `zh.animecube` | `providers/animecube.js` | 1.0.5 | ported, **broken and not published**: animecube.live was redesigned (November 2026) and its sources API is now obfuscated and token-gated; synthetic fixtures (reconstructed from what v1.0.5 parses) and compat tests only |

## Novel and whole-book sources (7 published)

These are clean-room LNReader-format adapters for authorized/private catalogs. They ship with
`https://example.invalid` and do nothing until the user enters a Base URL in the source settings.
They implement Yorin's optional `getBookFiles()` method; downloads remain native in Yorin.

| Source | ID | Catalog shape | Configuration |
|---|---|---|---|
| Configurable Book Table | `configurableBookTable` | HTML result tables | Base URL and search-path template |
| Configurable Book Cards | `configurableBookCards` | `z-bookcard`/custom cards | Base URL and search-path template |
| Configurable Book Shelf | `configurableBookShelf` | `.book-card`/list cards | Base URL and search-path template |
| Configurable Anna-Style Catalog | `configurableAnnaCatalog` | `/md5/` cards and `main-inner` details | Base URL and search-path template |
| Configurable Libgen-Style Catalog | `configurableLibgenCatalog` | Result tables and `ads.php?md5=` details | Base URL and search-path template |
| Configurable Z-Style Catalog | `configurableZLibraryCatalog` | `z-bookcard`, `/book/` details and `/dl/` files | Base URL and search-path template |
| Configurable Z-Style Catalog 2 | `configurableZLibraryCatalogAlt` | Second independent Z-style configuration | Separate Base URL and search-path template |
