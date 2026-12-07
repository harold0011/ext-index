# Agent guide

Read this file before changing the repository. Also read `CONTRIBUTING.md` and the relevant guide in `docs/`.

Picking the next source to port? [`docs/porting-triage.html`](docs/porting-triage.html) is a filterable
triage of every candidate in `keiyoushi/extensions-source` and `yuzono/anime-extensions` (open it in a
browser), bucketed by expected effort, with a "dropped" bucket recording what was tried and rejected this
session (and why) so it isn't re-attempted blind. It's a snapshot from 2026-12-06 — re-check the live
site before trusting a bucket, since several "easy" ones turned out Cloudflare-gated or dead despite every
static signal looking fine.

## Repository invariants

- Manga lives in `src/manga/<lang>/<name>/`; anime/video lives in `src/media/<lang>/<name>/`; LNReader/Yorin novel plugins live in `src/novel/<lang>/<name>/`.
- Published package names stay `<lang>.<name>`. Moving source files must never change package IDs, source IDs,
  script URLs, icon URLs, manifests, or hashes unless an intentional extension update requires it.
- Existing repository URLs must remain compatible:
  - manga: `https://raw.githubusercontent.com/harold0011/ext-index/repo/index.json`
  - media: `https://raw.githubusercontent.com/harold0011/ext-index/repo/media.json`
  - novels: `https://raw.githubusercontent.com/harold0011/ext-index/repo/novels.json`
- Build output normalizes internal `src/manga/` and `src/media/` paths to the historical published form. Do not
  remove that normalization without proving byte-for-byte compatibility.
- The consuming app handles browser headers, cookies, Cloudflare WebView challenges, and image requests. Do not
  add challenge-bypass code or hard-coded personal cookies/tokens.
- Preserve upstream attribution, license compatibility, `versionId`, fixed source IDs, language codes, and base
  URL behavior. Record the upstream path and commit in `extension.json` and `SOURCES.md`.

## Porting workflow

1. Prefer a source that matches an existing SDK theme or proven media-family adapter. See
   `docs/porting-triage.html` for a pre-sorted candidate list; verify reachability and scan the
   Kotlin for a captcha/challenge solver before committing to one (static signals undersell both).
2. Scaffold manga ports with `npm run new -- --upstream src/<lang>/<name> --yes` when possible.
3. Port upstream behavior, not only enough markup to make one page pass.
4. Verify the complete live flow: browse/search, details, chapters/episodes, and pages/streams.
5. Save public responses as fixtures and add focused expectations to `tests.json`.
6. Add or update the source row in `SOURCES.md` and keep README counts accurate.
7. Never publish a known-broken source. Mark it broken with a clear reason so the build excludes it.

## When to act on "behind upstream"

`npm run upstream` reporting a port as BEHIND is not itself a reason to touch it. Keiyoushi refactors
constantly; most of that drift is Kotlin-internal (renamed imports, a callback shape, a helper moved into
a shared library) and has no effect on a working port here.

- **Shared themes** (`sdk/themes/madara`, `mangathemesia`, `mmrcms`): worth syncing opportunistically,
  since one fix benefits every extension built on the theme. Still skip pure internal refactors with no
  behavioral delta; only port the part of the diff that changes what the site actually does.
- **Standalone sources** (their own Kotlin file, no theme): leave them alone. Do not re-port a source
  just because upstream rewrote it, however large the diff. Only act when the port is actually broken —
  it fails a fixture or live test, or the live site visibly misbehaves (wrong chapters, missing pages,
  search returning nothing) — or when a user asks for the specific upstream feature.
- If a large rewrite is reviewed and nothing in it fixes an actual bug here, record that it was checked
  (update the recorded commit) without porting the rewrite, so it stops showing as BEHIND for no reason.
- Working code that passes its tests and works live does not need upkeep merely to track upstream's Kotlin
  style. Match effort to user-visible breakage, not to diff size.

## Required checks

Use Node 24 or newer. Before committing, run at least:

```sh
npm run typecheck
npm run test:ext -- <package>
npm run test:unit
npm run validate
```

For shared SDK, theme, layout, build, or publishing changes, run the complete `npm test` and `npm run build`.
Treat fixture tests as regression coverage, not a substitute for live-flow verification. The app's conformance tests
remain authoritative for JavaScriptCore and its native host.

## Versions and compatibility

- New extensions start at `versionCode: 1`.
- When changing an already published extension's runtime output, run `npm run bump -- <package>` once.
- Do not bump versions for documentation-only changes or byte-identical source-layout moves.
- Before structural build changes, snapshot generated manifests and bundle hashes and compare them after the change.

## Git and publishing

- Use commit identity `harold0011 <harold0011@users.noreply.github.com>`.
- Push only to `origin` (`https://github.com/harold0011/ext-index.git`), normally `main` when explicitly requested.
- Preserve unrelated user changes and never rewrite published history.
- Do not commit secrets, login cookies, personal fixture data, generated dependency folders, or local configuration.
- A successful push to `main` triggers the workflow that rebuilds the `repo` branch; do not edit that branch by hand.
- Configurable novel adapters must default to `https://example.invalid`; private site URLs belong only in Yorin's per-plugin settings and must never be committed.
