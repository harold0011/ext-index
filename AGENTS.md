# Agent guide

Read this file before changing the repository. Also read `CONTRIBUTING.md` and the relevant guide in `docs/`.

## Repository invariants

- Manga lives in `src/manga/<lang>/<name>/`; anime/video lives in `src/media/<lang>/<name>/`.
- Published package names stay `<lang>.<name>`. Moving source files must never change package IDs, source IDs,
  script URLs, icon URLs, manifests, or hashes unless an intentional extension update requires it.
- Existing repository URLs must remain compatible:
  - manga: `https://raw.githubusercontent.com/harold0011/ext-index/repo/index.json`
  - media: `https://raw.githubusercontent.com/harold0011/ext-index/repo/media.json`
- Build output normalizes internal `src/manga/` and `src/media/` paths to the historical published form. Do not
  remove that normalization without proving byte-for-byte compatibility.
- The consuming app handles browser headers, cookies, Cloudflare WebView challenges, and image requests. Do not
  add challenge-bypass code or hard-coded personal cookies/tokens.
- Preserve upstream attribution, license compatibility, `versionId`, fixed source IDs, language codes, and base
  URL behavior. Record the upstream path and commit in `extension.json` and `SOURCES.md`.

## Porting workflow

1. Prefer a source that matches an existing SDK theme or proven media-family adapter.
2. Scaffold manga ports with `npm run new -- --upstream src/<lang>/<name> --yes` when possible.
3. Port upstream behavior, not only enough markup to make one page pass.
4. Verify the complete live flow: browse/search, details, chapters/episodes, and pages/streams.
5. Save public responses as fixtures and add focused expectations to `tests.json`.
6. Add or update the source row in `SOURCES.md` and keep README counts accurate.
7. Never publish a known-broken source. Mark it broken with a clear reason so the build excludes it.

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
