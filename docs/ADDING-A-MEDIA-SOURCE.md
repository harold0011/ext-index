# Adding a media source

Media sources (anime now; movies and TV later) are separate from manga extensions: their own SDK
(`@sdk/media`), their own runtime in the apps (one JavaScript context per source, with
`sdk/media/media-prelude.js` loaded first) and their own index, `media.json`. A manga app version
never sees them. What the apps implement is in [MEDIA-HOST.md](MEDIA-HOST.md).

Contents: [Rules](#rules) · [The layout](#the-layout) · [extension.json](#extensionjson) ·
[The SDK](#the-sdk) · [Porting a Zangetsu provider](#porting-a-zangetsu-provider) ·
[Fixtures and tests](#fixtures-and-tests) · [The compatibility suite](#the-compatibility-suite) ·
[Live runs and the probe](#live-runs-and-the-probe) · [Publishing](#publishing) ·
[When a site breaks](#when-a-site-breaks)

## Rules

On top of [CONTRIBUTING.md](../CONTRIBUTING.md):

- **No Cloudflare or captcha bypassing.** A challenge must surface as an error. The prelude turns a
  challenge page into a `challenge:` error and the apps offer the page in a WebView for the user to
  pass. Do not add solvers, clearance cookies, `browser: true` / `cf: true`, captcha services or
  headless-browser tricks; `npm run validate` refuses them.
- **Never fetch media segments.** A source returns playlists (or file URLs) and the headers they
  need; the player fetches segments. Reading a master playlist to list its renditions is fine.
- **No local network.** `fetch` refuses loopback, private and link-local addresses.
- **Credit upstream** in every file of a port (below) and in NOTICE.
- **Keep rotating keys in `keys.ts`**, so a key change is a one-line fix.
- No sources for sites whose main purpose is pirated movies or TV, and no debrid/torrent
  services, in this repository (users can add other repositories themselves).

## The layout

```
src/media/<lang>/<site>/
  extension.json   name, lang, versionCode, nsfw, "kind": "media", type, mediaApi, upstream
  index.ts         the MediaSource subclass: one method per app call; fetches, delegates
  api.ts           pure request building: URLs, headers, the episode-URL format
  parse.ts         pure response parsing: HTML/JSON → MediaItem, MediaDetail, Episode
  settings.ts      getSettings() and the default base URL
  keys.ts          every rotating key or token rule
  extractors/      one file per embed host: <host>.ts → VideoSource[]
  <extra>.ts       one clear job each: kitsu.ts (thumbnails), …
  icon.png         256×256 PNG
  fixtures/        saved responses (never segments)
  tests.json       routes, "media" cases, "mediaLive": {"query": …}
```

`index.ts` is the only file that touches `this.client`; `api.ts` and `parse.ts` stay plain
functions so they can be read (and diffed against upstream) on their own. Keep files under 400
lines.

## extension.json

```json
{
  "name": "HiAnime",
  "lang": "en",
  "versionCode": 1,
  "nsfw": false,
  "kind": "media",
  "type": ["anime"],
  "mediaApi": 1,
  "upstream": {
    "repo": "Spyou/zangetsu-providers",
    "path": "providers/hianime.js",
    "version": "1.2.2",
    "commit": "1e4e39d",
    "license": "MIT",
    "author": "Spyou"
  }
}
```

| Key | |
|---|---|
| `kind` | `"media"`: built into `media.json`, tested through the prelude |
| `type` | Non-empty array of `anime`, `movie`, `tv` |
| `mediaApi` | `1`, the prelude level the source is written for |
| `upstream` | For ports: all six fields. Leave it out for an original source |
| `broken` | Optional: why the source is not published. It is still built and tested, but left out of `media.json` |

The folder name is the source's `id` in `media.json` (`hianime`) and its default `__SOURCE_ID`.
Never rename it after release: the apps key library entries by `md5(repoURL|id)`.

## The SDK

```ts
// HiAnime (hianime.fm): the source's flow, one method per app call. Port of …
import { defineMediaExtension, type MediaDetail, type MediaItem, MediaSource, type VideoSource } from "@sdk/media";

class HiAnime extends MediaSource {
  readonly id = "hianime";
  readonly name = "HiAnime";
  readonly lang = "en";
  readonly defaultBaseUrl = "https://hianime.fm";

  override async search(query: string, page: number): Promise<MediaItem[]> { … }
  override async getDetail(url: string): Promise<MediaDetail> { … }
  override async getVideoSources(episodeUrl: string): Promise<VideoSource[]> { … }
}

export default defineMediaExtension(new HiAnime());
```

| `MediaSource` | |
|---|---|
| `search`, `getDetail`, `getVideoSources` | Required |
| `getHome`, `getHomePage`, `getEpisodes`, `getSettings` | Default to `[]` / `getDetail(...).episodes` |
| `client` | `MediaClient` over the prelude's `fetch`: `get`/`post` return the SDK's `Response` (`body`, `header()`, `asJsoup()`, `parseAs<T>()`); options `headers`, `referer`, `xhr`, `timeoutMs`, `followRedirects`, `ensureSuccess` (default true). `text()`/`json()` return `""`/`null` on failure, except for a Cloudflare check, which always propagates |
| `baseUrl` | The `baseUrl` setting when the user set one, else `defaultBaseUrl` |
| `setting(key, fallback)` | The user's value from `__settings[__SOURCE_ID]` |
| `sourceId` | What items carry as `sourceId` |

Also from `@sdk/media`: the models (`MediaItem`, `MediaDetail`, `Episode`, `VideoSource`,
`Subtitle`, `SkipSegment`, `HomeSection`, `SettingDef`), `hls.ts` (`parseHlsMaster`,
`qualitySources(masterUrl, playlist, template, {maxHeight, includeAuto})` → "auto" plus one source
per height), `prelude()` (typed access to `htmlText`, `unpackJs`, `aesDecrypt`, `base64ToBytes`,
`sha256Hex`, …), and the pure parts of the manga SDK: `parseHtml`, `HttpUrl`, `FormBody`,
`jsonBody`, the crypto helpers (`utf8Decode`, `md5Bytes`, `aesCbcDecrypt`, …). Import from
`"@sdk/media"`, never `"@sdk"`.

Return `VideoSource`s with the headers the CDN needs (usually `Referer` and `Origin` of the embed
host, and its `User-Agent`); the players send them on every playlist, segment and subtitle
request. Use `kind` (`sub`, `dub`, `raw`) honestly: never put a sub stream under a dub label.

Prefer the host's AES (`prelude().aesDecrypt({mode: "cbc", keyHex, ivHex, dataB64})`) to a
JavaScript AES: it is native in both apps.

## Porting a Zangetsu provider

Zangetsu providers ([Spyou/zangetsu-providers](https://github.com/Spyou/zangetsu-providers), MIT
per its README) are single-file scripts of global functions. They also run unchanged in the apps
(the prelude collects their functions), but a port in this layout is easier to review, test and
fix.

1. Copy the provider into `test/compat/zangetsu/` **unchanged**, and add it to `compat.json` with
   its version.
2. `npm run new` is for manga; create `src/media/<lang>/<site>/` by hand from an existing media port.
3. Every `.ts` file's first line says what the file is and ends with the credit, for example
   `// HiAnime parsing: …. Port of Spyou/zangetsu-providers providers/hianime.js v1.2.2 (MIT, (c) Spyou).`
   `npm run validate` checks the path, version and `MIT, (c) Spyou`.
4. Keep upstream's names where the code moved (`parseServers`, `serverRank`, `extractZoko`) and
   its comments' reasons, so a diff against a new upstream version is easy.
5. Move constants that rotate (XOR keys, AES keys, IVs, token rules) to `keys.ts`.
6. Never copy code from the Zangetsu **app** (GPL-3.0); it is behaviour reference only.

## Fixtures and tests

`tests.json` for a media source:

```json
{
  "routes": [{ "url": "https://hianime.fm/search?keyword=frieren", "file": "fixtures/hianime-search-frieren.html" }],
  "media": [
    { "name": "search finds Frieren", "call": "search", "args": ["frieren"], "expect": { "minResults": 1, "firstTitleMatches": "^Frieren" } },
    { "name": "detail", "call": "getDetail", "args": ["frieren-beyond-journeys-end-481"], "expect": { "hasEpisodes": true, "malId": 52991, "count": 28, "monotonic": true } },
    { "name": "sources", "call": "getVideoSources", "args": ["hianime://sub/9227/1"], "expect": { "someHls": true, "headersHaveReferer": true, "subtitleLangs": ["en"] } }
  ],
  "mediaLive": { "query": "frieren" }
}
```

Media cases live under `media`, never `cases`/`live` (the apps' manga conformance tests read
those). Calls: `getInfo`, `getHome`, `getHomePage`, `search`, `getDetail`, `getEpisodes`,
`getVideoSources`, `getSettings`; missing arguments default (`search` page 1, options `{}`). A case
can pass `"settings": {…}` for `__settings`.

| Expectation | Passes when |
|---|---|
| `minResults: n` | the result list has at least n items |
| `firstTitleMatches: "re"` | the first item's title matches (case-insensitive) |
| `titleMatches: "re"` | the detail's title matches |
| `hasEpisodes: true` | the detail (or episode list) is non-empty |
| `malId: n` | the detail's `malId` is n |
| `count: n` | exactly n episodes (or results) |
| `monotonic: true` | episode numbers strictly increase |
| `someHls: true` | at least one source is HLS |
| `headersHaveReferer: true` | every source carries a Referer |
| `subtitleLangs: [...]` | each listed language is among the subtitles |
| `paths: {...}` | tests.json path expectations on the raw result (`"0.quality": "auto"`, `{"contains": …}`, `{"gt": …}`) |
| `error: "re"` | the call fails with a matching message |

Routes work as for manga (exact URL or `"match": "prefix"`) and may add `status` and `headers`.
A request for a segment (`.ts`, `.m4s`, `.mp4`, …) fails the case. Record fixtures from a live
run instead of writing them by hand:

```sh
npm run live -- en.hianime --query frieren --save   # adds fixtures/ and routes to tests.json
npm run test:ext en.hianime                         # then write the media cases
```

Fixture captures are snapshots: stream URLs in them expire, which does not matter offline.

## The compatibility suite

`npm run test:compat` loads each unmodified Zangetsu file from `test/compat/zangetsu/` through the
prelude and runs its port's `media` cases against the port's fixtures. It proves two things: the
prelude gives Zangetsu scripts everything they call, and the port answers like its upstream.
`compat.json` can `rewrite` URL prefixes (a site that moved domains since the vendored version)
and `skip` a case with a reason. `npm test` includes it.

## Live runs and the probe

```sh
npm run live -- en.hianime                  # search (mediaLive.query) → detail → episode 1 → sources
npm run live -- en.anikoto --query dandadan --episode 3
npm run live -- en.hianime --probe          # also: codecs, segment format, Referer needs, subtitle format
```

The probe reads the master and the lowest variant's playlist, makes **one ranged request** (2 KB)
for the first segment with and without the source's Referer/Origin, and sniffs it (MPEG-TS and its
codecs, fMP4, a fake PNG header, Matroska). That is the only time the harness touches a segment.
A Cloudflare check is reported as `CF`, never bypassed.

## Publishing

`npm run build` writes `dist/media.json` beside the manga `dist/index.json`, plus
`dist/media-prelude.js`:

```json
[{
  "name": "HiAnime", "pkg": "en.hianime", "kind": "media", "mediaApi": 1, "type": ["anime"],
  "versionCode": 1, "versionName": "1.1", "lang": "en", "nsfw": false,
  "file": "en.hianime.js", "sha256": "…", "icon": "icon/en.hianime.png",
  "id": "hianime", "baseUrl": "https://hianime.fm", "hasSettings": true
}]
```

The apps refuse a script whose SHA-256 does not match, and update when `versionCode` grows. Bump
it for every change to the built script (SDK and prelude changes count); `npm run validate`
compares with the published `media.json` and says when. Changing `media-prelude.js` is an app
change too: update `sdk/media/media-prelude.sha256`, [MEDIA-HOST.md](MEDIA-HOST.md) and both apps
together.

## When a site breaks

1. `npm run live -- <pkg> --probe` shows which step fails.
2. A domain move: change `DEFAULT_BASE_URL` in `settings.ts` (users can already override it), and
   add a `rewrite` for the compat suite.
3. A rotated key: `keys.ts`.
4. A redesign you cannot follow without bypassing protections: set `"broken"` in
   `extension.json` with the reason (the source stays built and tested but leaves `media.json`) and
   say so in SOURCES.md. `zh.animecube` is the example.
