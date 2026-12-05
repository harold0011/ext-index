# Source catalog

Current inventory: **23 manga extensions**, **9 published media sources**, and **1 unpublished broken media
experiment** (33 packages total). The tables below are the canonical human-readable inventory; the generated
`dist/index.json` and `dist/media.json` remain the publishing authority.

Every extension here was ported by hand from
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
| `sdk/themes/madara` | `lib-multisrc/madara` | `d9420cd1` | `en.mangasushi` |
| `sdk/themes/mangathemesia` | `lib-multisrc/mangathemesia` | `d9420cd1` | `en.asterscans` |
| `sdk/themes/mmrcms` | `lib-multisrc/mmrcms` | `d9420cd1` | `en.readcomicsonline` |

## Manga extensions (23 published)

| Extension | Package | Upstream path | Theme / libs | Commit | Status |
|---|---|---|---|---|---|
| Mangahere | `en.mangahere` | `src/en/mangahere` | — | `d9420cd1` | ported, fixture + live tests |
| Weeb Central | `en.weebcentral` | `src/en/weebcentral` | — | `d9420cd1` | ported, fixture + live tests |
| MangaDex | `all.mangadex` | `src/all/mangadex` | `lib:i18n` | `d9420cd1` | ported (62 languages, source IDs equal upstream's), fixture + live tests, unit tests for filters, settings and the MD@Home refresh; no login, no MD@Home reports (upstream has none) |
| Read Comics Online | `en.readcomicsonline` | `src/en/readcomicsonline` | `lib-multisrc/mmrcms` (`sdk/themes/mmrcms`) | `d9420cd1` | ported, no fixtures (site behind a Cloudflare check; a 2026 web archive copy has an older layout); live test in the app only |
| Comick (Unoriginal) | `all.comicklive` | `src/all/comicklive` | — | `d9420cd1` | ported, fixture + live tests |
| Atsumaru | `en.atsumaru` | `src/en/atsumaru` | — | `d9420cd1` | ported, fixture + live tests |
| Asura Scans | `en.asurascans` | `src/en/asurascans` | — | `d9420cd1` | ported, fixture + live tests; tile unscrambling via `getImageTransform` |
| Kagane | `all.kagane` | `src/all/kagane` | — | `d9420cd1` | ported (18 languages), fixtures built from upstream's DTOs (API behind a Cloudflare check); live tests need the check solved |
| MangaFire | `all.mangafire` | `src/all/mangafire` | — | `d9420cd1` | ported (7 languages), fixture + live tests; VRF signing verified against a JVM run of upstream's code; automatic shape-captcha solving runs upstream's OpenCV.js solver in the host WebView but has never run against a live captcha (otherwise "Open in WebView") |
| Comix | `en.comix` | `src/en/comix` | — | `d9420cd1` | ported; details have fixture + live tests; browse, chapter list and reader run upstream's page scripts in the host WebView (checked in desktop Chrome, not in the app; no tests); no native taps or request blocking; grid descrambling via `getImageTransform` (unit cases only); XOR-encoded images not supported |
| Mangasushi | `en.mangasushi` | `src/en/mangasushi` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests; theme example (MangaAjax chapters) |
| Aster Scans | `en.asterscans` | `src/en/asterscans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `d9420cd1` | ported, fixture + live tests; theme example |
| Manhua Plus | `en.manhuaplus` | `src/en/manhuaplus` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests; upstream's User-Agent swap for *.wordpress.com images is not needed (the apps send a browser's headers) |
| ManhuaHot | `en.manhuahot` | `src/en/manhuahot` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests |
| LHTranslation | `en.lhtranslation` | `src/en/lhtranslation` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported (versionId 2, as upstream), fixture + live tests; MangaAjax chapters |
| Manga Eclipse | `en.mangaeclipse` | `src/en/mangaeclipse` | `lib-multisrc/madara` (`sdk/themes/madara`) | `d9420cd1` | ported, fixture + live tests |
| Rackus | `en.rackus` | `src/en/rackus` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `d9420cd1` | ported (versionId 3, as upstream; upstream's package is `en.pmscans`), fixture + live tests |
| Madara Scans | `en.madarascans` | `src/en/madarascans` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `d9420cd1` | ported, fixture + live tests; hides paid chapters by default (setting, `MangaThemesiaPaidChapterHelper`) |
| AnzManga | `es.anzmanga` | `src/es/anzmanga` | `lib-multisrc/mmrcms` (`sdk/themes/mmrcms`) | `75042c1e` | ported, fixture + full live flow verified; Google Drive chapter images are rewritten to the reliable googleusercontent host |
| UnderTranslations | `es.undertranslations` | `src/es/undertranslations` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified |
| Cerberus Series | `es.cerberusseries` | `src/es/cerberusseries` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified; upstream base URL includes `/wp` |
| Rakuen Translations | `es.rakuentranslations` | `src/es/rakuentranslations` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified |
| Uchuujin Projects | `es.uchuujinprojects` | `src/es/uchuujinprojects` | `lib-multisrc/mangathemesia` (`sdk/themes/mangathemesia`) | `75042c1e` | ported, fixture + full live flow verified |

## Media sources (9 published, 1 unpublished)

Ports of [Spyou/zangetsu-providers](https://github.com/Spyou/zangetsu-providers) (MIT, (c) Spyou)
at commit `1e4e39d`, published in `media.json` (mediaApi 1). See
[docs/ADDING-A-MEDIA-SOURCE.md](docs/ADDING-A-MEDIA-SOURCE.md).
AniWave, AnimeKai, Anichi and AnimeSogo are ports of the Apache-2.0-licensed
[yuzono/anime-extensions](https://github.com/yuzono/anime-extensions) AniKoto theme family.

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
| AnimeCube | `zh.animecube` | `providers/animecube.js` | 1.0.5 | ported, **broken and not published**: animecube.live was redesigned (November 2026) and its sources API is now obfuscated and token-gated; synthetic fixtures (reconstructed from what v1.0.5 parses) and compat tests only |
