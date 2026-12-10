# ext-index

JavaScript extensions for manga, anime and novel readers that run them in JavaScriptCore, QuickJS or another embedded JS engine. Manga
extensions are TypeScript ports of sources from [keiyoushi/extensions-source](https://github.com/keiyoushi/extensions-source),
each built into a single JavaScript file; media (anime) sources share a small runtime, `media-prelude.js`, and novel
sources use Yorin's LNReader-compatible plugin contract.

Not affiliated with Tachiyomi, Mihon, TachiyomiJ2K, Keiyoushi or any app that can read this index. This repository
hosts code only: it does not host, store or distribute any manga, anime or other content.

## What is available

The repository currently contains **70 extension packages**:

| Kind | Published | Languages | Notes |
| --- | ---: | --- | --- |
| Manga | **51** | English, Spanish, multilingual | Includes MangaDex (62 language sources), MangaFire (7), Kagane (18), and Comick |
| Anime / media | **11** | Arabic, English, Spanish | Search, details, episodes and playable streams |
| Novel / book files | **7** | Configurable | LNReader-compatible adapters for authorized generic, Anna-style, Libgen-style and Z-style catalogs with EPUB/PDF files |
| Unpublished experiments | **1** | Chinese | AnimeCube is retained for fixtures and compatibility work but is marked broken and excluded from `media.json` |

See **[SOURCES.md](SOURCES.md)** for the complete table of every package, its language, upstream,
porting status, test coverage, and known limitations.

## Repository URLs

Paste a URL into a compatible app's repository settings. Each list is maintained by its own project; this repository
builds the first three.

| What | Format | URL |
| --- | --- | --- |
| **Manga (this repo)** | JS extension index | `https://raw.githubusercontent.com/harold0011/ext-index/repo/index.json` |
| **Anime (this repo)** | media index | `https://raw.githubusercontent.com/harold0011/ext-index/repo/media.json` |
| **Novels / books (this repo)** | LNReader plugin index | `https://raw.githubusercontent.com/harold0011/ext-index/repo/novels.json` |
| Aidoku community sources | Aidoku source list (`.aix`) | `https://aidoku-community.github.io/sources/index.min.json` |
| Keiyoushi extensions | Mihon/Tachiyomi APK repo (Android) | `https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.min.json` |

- **JS and media indexes:** read by apps that run extensions in an embedded JS engine (iOS, Android and desktop).
- **Aidoku source lists:** for apps that load Aidoku `.aix` packages.
- **APK repos:** Android only.

The third-party lists are linked as published by their projects ([aidoku-community/sources](https://github.com/aidoku-community/sources),
[keiyoushi/extensions](https://github.com/keiyoushi/extensions)); report problems with them there.

## How this repository works

The Publish workflow rebuilds the `repo` branch on every push to `main`. Each index entry lists the script file, its
SHA-256 (the app refuses a file that does not match), the host API level it needs, and the sources it contains with
their IDs.

## Layout

```
sdk/src/               the SDK: source base class, models, filters, settings, HTTP, Jsoup-style HTML,
                       OkHttp-style URLs, dates, i18n, crypto (import from "@sdk")
sdk/themes/<theme>/    ports of keiyoushi's lib-multisrc themes: madara, mangathemesia, mmrcms
                       (import from "@sdk/themes/<theme>")
sdk/media/             the media SDK (import from "@sdk/media") and media-prelude.js, the runtime
                       the apps load before every media source
sdk/test/              unit tests for the SDK, the prelude and the Node harness
src/manga/<lang>/<name>/ one manga extension
src/media/<lang>/<name>/ one media extension; both kinds still publish as <lang>.<name>
  extension.json       name, lang, versionCode, nsfw, upstream path and commit
  index.ts             the source class; `export default defineExtension([...])`
  api.ts, parse.ts …   standalone sources only: requests, parsing, dto.ts, filters.ts, settings.ts
                       (the layout: docs/ADDING-A-SOURCE.md#the-layout)
  icon.png             upstream's res/mipmap-xxxhdpi/ic_launcher.png (the theme's for multisrc ports)
  fixtures/            saved responses from the site
  tests.json           what the port should return for those fixtures
  "kind": "media"      marks media metadata; see docs/ADDING-A-MEDIA-SOURCE.md
src/novel/<lang>/<name>/ one LNReader/Yorin novel source with novel.json and index.ts
src/novel/<lang>/<name>/icon.svg per-source novel repository icon
assets/novel-source.svg fallback icon for configurable novel adapters
test/compat/zangetsu/  unmodified Zangetsu provider scripts (MIT, (c) Spyou), run through the prelude
scripts/               build, Node test harness, validation, scaffolding and debugging tools
docs/                  ADDING-A-SOURCE.md (the guide) and ARCHITECTURE.md
.github/               CI, the pull request template and issue forms
```

## Contributing

Ports of keiyoushi sources are welcome, and original sources within the rules. Read
**[CONTRIBUTING.md](CONTRIBUTING.md)** first: what is accepted, licensing, content rules, the
pull request checklist and how review works. A source that stopped working can be reported with
the "Broken source" issue form.

Agents and automated contributors must also follow **[AGENTS.md](AGENTS.md)**. It records the
compatibility, testing, source-layout, commit-identity, and publishing rules that must survive across sessions.

## Developing

Requires Node 24 or later. No Xcode is needed to port, test or debug a source.

```sh
npm install
npm run new                               # scaffold a source (from keiyoushi with --upstream src/<lang>/<name>)
npm run debug -- <ext> popular 1          # run one call live: requests, selectors, result
npm run debug -- <ext> popular 1 --save   # ...and keep the responses as fixtures and a test case
npm run test:ext <ext>                    # one extension's fixture tests, in Node
npm test                                  # SDK tests and every extension's fixture tests
npm run live -- <ext>                     # popular → details → chapters → pages on the real site
npm run live -- <media> --probe           # media: search → detail → episode → streams, and what the player gets
npm run test:compat                       # raw Zangetsu providers through the media prelude
npm run build:novels                      # build LNReader plugins and novels.json
npm run check                             # typecheck, tests, validation: what CI runs
npm run status                            # versions, upstream commits, tests per extension
npm run upstream                          # which ports are behind keiyoushi
```

**[docs/ADDING-A-SOURCE.md](docs/ADDING-A-SOURCE.md)** walks through porting a source (theme or
standalone), writing a custom source in the standard layout, the Kotlin → SDK cheatsheet, settings, filters, multi-language extensions, fixtures,
tests, updating a port from upstream and debugging a broken one.
**[docs/ADDING-A-MEDIA-SOURCE.md](docs/ADDING-A-MEDIA-SOURCE.md)** covers media (anime) sources and
**[docs/MEDIA-HOST.md](docs/MEDIA-HOST.md)** the bridge the apps implement for them.
**[docs/ADDING-A-NOVEL-SOURCE.md](docs/ADDING-A-NOVEL-SOURCE.md)** covers LNReader-compatible novel
plugins, configurable base URLs, and Yorin's optional whole-book EPUB/PDF method.
**[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** describes the SDK layers, the host contract, the
build and publish pipeline, themes and the Node harness (with its known differences from the app).

The Node harness runs each `tests.json` against its fixtures with a Node implementation of the
host. The app's conformance tests, which use the real host (JavaScriptCore + SwiftSoup), remain the
authority; run them with this repo checked out next to the app:

```sh
cd ../your-app-checkout
swift test --package-path Packages/MangaKit --filter ExtensionConformanceTests
LIVE_TESTS=1 swift test --package-path Packages/MangaKit --filter ExtensionConformanceTests
```

When updating a port, bump `versionCode` (`npm run bump -- <ext>`); the app offers the update when
the index has a higher one, and `npm run validate` fails when a changed script was not bumped.

## Host API

Scripts run with no network, DOM or timers of their own. Everything goes through `__host`
(host API level 2, `sdk/src/host.ts`), which the SDK wraps: HTTP through the app's client
(cookies, rate limits, Safari browser headers), HTML parsing, per-source settings, MD5/SHA-256,
Base64, logging, evaluation of a site's script in a separate, empty context, and (level 2) a
WebView and image tile transforms. The contract is shared with the Android app; see
[ARCHITECTURE.md](docs/ARCHITECTURE.md#the-host-contract-do-not-change-it) before touching it.

## License

Apache License 2.0, as upstream. See `LICENSE` and `NOTICE`.
