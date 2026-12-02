# Zangetsu compatibility suite

Unmodified provider scripts from [Spyou/zangetsu-providers](https://github.com/Spyou/zangetsu-providers)
at commit `1e4e39d`, MIT licensed per that repository's README (the MIT text is in this
repository's NOTICE). Copyright (c) Spyou.

`npm run test:compat` loads each file through `sdk/media/media-prelude.js`, exactly as the apps
load a Zangetsu-format source, and runs the `media` cases of the matching port
(`compat.json` maps file → port) against the port's fixtures. A passing run means the prelude
gives these scripts everything they call, and that the port and its upstream agree on the same
site responses.

`compat.json`:

| Field | Meaning |
|---|---|
| `pkg` | The port whose `tests.json` and fixtures are used |
| `version` | The upstream version vendored here (the port's header names the same one) |
| `rewrite` | URL prefix → prefix, applied before route matching, for domains the site has since moved from |
| `skip` | Case name → why upstream is expected to differ from the port on it |

Do not edit the `.js` files: replace them with a newer upstream version and update `version`.
