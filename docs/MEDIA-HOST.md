# The media host (mediaApi 1)

What the apps implement to run media sources: the native bridge `__mediaHost` that
`sdk/media/media-prelude.js` is written against, the load sequence, and the calls the app makes.
The Node harness (`scripts/lib/media-runner.mjs`) implements the same bridge for tests.

The manga host (`__host`, API level 2, [ARCHITECTURE.md](ARCHITECTURE.md#the-host-contract-do-not-change-it))
is not touched: media sources run in their own contexts with their own bridge.

## Load sequence

One JavaScript context per installed media source (JavaScriptCore on iOS, QuickJS on Android).
Contexts are never shared between sources, and never with manga extensions.

1. Create the context. Install `__mediaHost` (below) and two globals:
   - `__SOURCE_ID`: the source's id (`id` in `media.json`, or `id` in a Zangetsu manifest).
   - `__settings`: `{ "<__SOURCE_ID>": { "<key>": value, … } }`, the user's values for the keys
     `getSettings()` declared. Replace the whole object when a setting changes. Secrets are read
     from the Keychain / EncryptedSharedPreferences into this object at load time.
2. Evaluate `media-prelude.js`. The apps bundle their own copy; its SHA-256 must equal
   `sdk/media/media-prelude.sha256` for the mediaApi level the app implements.
3. Evaluate the source script. For an entry of our `media.json`, refuse a file whose SHA-256 does
   not match the entry. A Zangetsu-format script (repo `{sources:[…]}`) is trusted on first use
   and shown as unverified.
4. Call `__mediaRuntime.describe()` once. It returns JSON:
   `{ "mediaApi": 1, "format": "sdk" | "zangetsu", "info": {…getInfo()}, "settings": [SettingDef…], "methods": ["getInfo", "search", …] }`.
5. Make calls with `__mediaRuntime.invoke(method, argsJSON, callback)`. `argsJSON` is a JSON
   array; `callback(error, resultJSON)` runs exactly once, with `error` a string or `null`.

### Calls

| Method | Arguments | Result |
|---|---|---|
| `getInfo` | `[]` | `{name, lang, baseUrl, logo, type, version}` |
| `getHome` | `[options]` | `[{title, id?, items: [MediaItem]}]`; a row with `id` pages through `getHomePage` |
| `getHomePage` | `[rowId, page, options]` | `[MediaItem]` |
| `search` | `[query, page, options]` | `[MediaItem]` |
| `getDetail` | `[url, options]` | `MediaDetail`: a MediaItem plus `description, status, genres, studios, episodes: [Episode], malId?, anilistId?, tmdbId?, tmdbIsTv?` |
| `getEpisodes` | `[url, options]` | `[Episode]`: `{id, number, title, url, thumbnail?}` |
| `getVideoSources` | `[episodeUrl, options]` | `[VideoSource]`, normalised (below) |
| `getSettings` | `[]` | `[SettingDef]`: `{key, label, type: "text"|"secret"|"bool"|"enum", default, options?: [{value, label}]}` |

`options` is `{category?: "sub" | "dub"}` plus anything later levels add; send `{}` when unset.
`MediaItem` is `{id, title, url, cover?, englishTitle?, type?, year?, genres?, subCount?, dubCount?, sourceId?}`.
Unknown fields are allowed everywhere; keep them (for example AniKoto's
`subtitleSkewSeconds`/`subtitleSkewAfterSeconds`).

The prelude normalises every `getVideoSources` result, whatever the source format:

```json
{
  "url": "https://…/master.m3u8",
  "quality": "auto",
  "container": "hls",
  "headers": { "User-Agent": "…", "Referer": "https://…/", "Origin": "https://…" },
  "kind": "sub",
  "audioLang": "ja",
  "label": "Zoko",
  "subtitles": [{ "url": "https://…/eng.vtt", "lang": "English", "label": "English", "format": "vtt", "default": true }],
  "skips": [{ "type": "intro", "start": 0, "end": 89 }]
}
```

`container` is `hls`, `mp4` or `mkv` (guessed from the URL when the source left it out); `kind` is
`sub`, `dub` or `raw`; `headers` must be sent with **every** request for that stream: playlists,
segments, keys and subtitles (see [Measured](#measured-november-2026)). `skips` is optional.

### Errors

`invoke` errors are strings. One prefix has a meaning:

- `challenge: <host> is showing a Cloudflare or captcha check` — a response looked like a
  Cloudflare/captcha page and the call came back empty or failed because of it. Offer
  "Open in WebView" for `https://<host>/`. Never solve it automatically (the house rule). After
  the user passes it, attach that host's WebView cookies, and the WebView's User-Agent, to later
  requests of this source to that host.

Anything else reads `<Source name> <method> failed: <message>` (with a stack after a newline).

## The bridge: `__mediaHost`

Every member is required unless marked optional.

### `apiLevel`

The number `1`.

### `http(requestJSON, callback)`

Sends one HTTP request. `callback(error, responseJSON)` runs exactly once, asynchronously.

Request:

```json
{
  "url": "https://hianime.fm/api/theme/episode/list/481",
  "method": "GET",
  "headers": { "User-Agent": "…", "Referer": "https://hianime.fm/watch/…", "X-Requested-With": "XMLHttpRequest" },
  "body": null,
  "timeoutMs": 20000,
  "followRedirects": true,
  "responseType": "text",
  "sourceId": "hianime"
}
```

| Field | Meaning |
|---|---|
| `url` | Absolute `http`/`https` URL. The prelude already refuses other schemes, `localhost`, `.local`, and literal loopback, private, link-local and CGNAT addresses; the host must refuse them too **after DNS resolution** (a public name can resolve to a private address). |
| `method` | Upper case. |
| `headers` | Name → value, as the source wrote them. When there is no `User-Agent`, send the app's default (Safari-like). Do not add a Referer. |
| `body` | Text body or `null`. JSON bodies arrive already serialised with a `Content-Type`. |
| `timeoutMs` | 1–60 000; the whole request, including redirects and the body. On expiry fail with `"timeout after <n> ms"`. |
| `followRedirects` | `false`: return the 3xx response itself (its `location` header readable). |
| `responseType` | `"text"`: decode the body with its charset (UTF-8 by default). `"base64"`: the raw bytes, Base64. |
| `sourceId` | For logs, rate limiting and the per-source cookie jar. |

Response (`responseJSON`):

```json
{
  "status": 200,
  "statusText": "OK",
  "url": "https://hianime.fm/api/theme/episode/list/481",
  "headers": { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  "setCookie": ["session=abc; Path=/; HttpOnly"],
  "body": "{\"status\":true,\"html\":\"…\"}"
}
```

| Field | Meaning |
|---|---|
| `status`, `statusText` | As received. **Every status is a response**, 4xx and 5xx included: never an error. |
| `url` | The final URL after redirects. |
| `headers` | Lower-case names; repeated headers joined with `", "`. `set-cookie` is left out here. |
| `setCookie` | Every `Set-Cookie` value, in order (the prelude also exposes them joined as `headers["set-cookie"]`). |
| `body` | Text or Base64, per `responseType`. Cap it (for example 20 MB) and fail with `"response too large"` beyond that. |

`error` (a string, `responseJSON` `null`) is only for transport failures: DNS, TLS, connection,
timeout, refused address, size cap.

Cookies: one jar per source, apart from the manga sources, the app's own requests and other
media sources. Store `Set-Cookie` from responses and send matching cookies, as a browser would.

Cloudflare: do **not** detect or solve challenges in the host; return the response as it is. The
prelude recognises them (`cf-mitigated: challenge`, or a 403/429/503 page with Cloudflare,
reCAPTCHA, hCaptcha or Turnstile markers) and fails the request. `browser: true` / `cf: true` in a
Zangetsu `fetch` call are ignored: they never start a solver.

### `setTimer(ms, callback)` → `id`

Runs `callback()` once after `ms` milliseconds (0 or more) on the context's thread. Returns a
number that identifies the timer. The prelude builds `setTimeout` on it, and also uses it as a
backstop for `fetch` timeouts.

### `clearTimer(id)`

Cancels a pending timer. Unknown or fired ids are ignored.

### `aes(requestJSON)` → `responseJSON`

Synchronous AES decryption (CommonCrypto on iOS, `javax.crypto` on Android).

```json
{ "op": "decrypt", "mode": "cbc", "keyHex": "693f4c4d…", "ivHex": "57303b32…", "dataB64": "wdeBruh3…", "padding": "pkcs7" }
```

| Field | Meaning |
|---|---|
| `op` | Always `"decrypt"` at mediaApi 1. |
| `mode` | `"cbc"`, `"ctr"` or `"ecb"`. |
| `keyHex` | 32, 48 or 64 lower-case hex digits: AES-128, -192 or -256. |
| `ivHex` | 32 hex digits; for CTR, the initial counter block (incremented as a 128-bit big-endian number, `AES/CTR/NoPadding`). `""` for ECB. |
| `dataB64` | Standard Base64 with padding (the prelude converts URL-safe input). |
| `padding` | `"pkcs7"` (remove and verify PKCS#7 padding) or `"none"`. CTR is always `"none"`. |

Reply `{"dataB64": "<plaintext, Base64>"}`, or `{"error": "<message>"}` (bad key length, bad
padding, data not a multiple of 16 for CBC/ECB). The prelude turns the bytes into UTF-8 text,
Base64, hex or a byte array as the source asked.

### `log(level, message)`

`level` is `"debug"`, `"info"`, `"warn"` or `"error"`. The prelude's `console.*` lands here
(iOS: `Logger`, category `media.<sourceId>`).

### `parseHtml(html, baseUri)` → element (optional)

The manga host's Jsoup-style element tree (`HostElement` in `sdk/src/host.ts`), so SDK sources can
use `parseHtml` / `Response.asJsoup()`. The Zangetsu ports do not need it. A host without it makes
those calls fail with "this host has no HTML parser".

## What the prelude gives sources

Globals (Zangetsu-compatible): `fetch(url, {method, headers, body, timeoutMs, followRedirects |
redirect: "manual", responseType})` → `{ok, status, statusText, headers, setCookie, url,
redirected, body, text(), json()}`; `setTimeout`/`clearTimeout`; `atob`/`btoa`; `base64ToBytes`
(standard or URL-safe, returns an array), `bytesToB64`, `bytesToHex`; `sha256Hex` (a Promise);
`aesDecrypt({mode, keyHex, ivHex, dataB64, padding?, output?})` (a Promise); `unpackJs` (Dean
Edwards packer, bases 2–62); `htmlText`; `absUrl` (RFC 3986); `extractVideo` (always rejects with
"unsupported host" at mediaApi 1); `console`; `__SOURCE_ID`; `__settings`. It also installs a
minimal `__host` (HTML parsing, logging, hashing) so the SDK's HTML classes work.

Registration: if the script defined `__mediaExtension` (an SDK bundle from
`defineMediaExtension`), its methods are used; otherwise the global functions `getInfo`,
`getHome`, `getHomePage`, `popular`, `latest`, `search`, `getDetail`, `getEpisodes`,
`getVideoSources`, `getSettings` are collected (Zangetsu format). `getInfo`, `search`,
`getDetail` and `getVideoSources` are required. Missing `getHome`/`getHomePage`/`getSettings`
return `[]`; a missing `getEpisodes` reads `getDetail(...).episodes`.

## Measured (November 2026)

`npm run live -- <pkg> --probe` on HiAnime and AniKoto (Frieren, Dandadan, Solo Leveling, episode 1):

| | HiAnime (Zoko) | AniKoto (VidPlay / MegaPlay) |
|---|---|---|
| Container | HLS, master with 360p/720p/1080p variants (no `CODECS`) | HLS, master with one 1080p variant (`avc1.640032,mp4a.40.2`) |
| Segments | MPEG-TS, H.264 + AAC, not encrypted | MPEG-TS, H.264 + AAC (+ ID3), not encrypted |
| Headers | Playlist and segments: 403 without the Referer/Origin, 200/206 with them; subtitles mostly the same (one of three CDNs served them without) | Playlist, segments and subtitles: 403 without, 200/206 with |
| Subtitles | WebVTT, one language (en) | WebVTT, up to nine languages |

So the players must send the source's headers on segment and subtitle requests, not only on the
playlist (AVPlayer: `AVURLAssetHTTPHeaderFieldsKey` or the loopback proxy; Media3: the data
source factory's default request properties). No MP4 or MKV was seen from these two sources.
