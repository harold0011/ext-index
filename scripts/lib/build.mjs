// Bundles extensions with esbuild into dist/<pkg>.js, copies icons to dist/icon/<pkg>.png and
// builds the index entries the apps read (fields must stay as they are: see docs/ARCHITECTURE.md).
// Manga extensions go to dist/index.json; media sources ("kind": "media") to dist/media.json,
// which manga-only app versions never read.
import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import vm from "node:vm";
import * as esbuild from "esbuild";
import { distDir, findExtensions, readMeta, root } from "./extensions.mjs";
import { generateId } from "../source-id.mjs";
import { LoadedMedia, MEDIA_API, PRELUDE_FILE } from "./media-runner.mjs";
import { buildNovels } from "./novels.mjs";

export const isMedia = (meta) => meta?.kind === "media";

/**
 * esbuild labels bundled modules with their repository path. Keep those labels on the historical
 * `src/<lang>/<name>/...` shape so a contributor-only move between kind directories does not
 * change the published script bytes, SHA-256 or required versionCode.
 */
async function normalizeSourcePathComments(outfile) {
  const code = await readFile(outfile, "utf8");
  const normalized = normalizeSourcePaths(code);
  if (normalized !== code) await writeFile(outfile, normalized);
}

export function normalizeSourcePaths(code) {
  return code.replace(/^(\s*\/\/\s+)src\/(?:manga|media)\//gm, "$1src/");
}

/** Loads a built bundle with a stub host and returns what each source says about itself. */
export function describeSources(code, pkg) {
  const stubHost = {
    apiLevel: 1,
    prefGet: () => null,
    prefSet: () => {},
    log: () => {},
  };
  const sandbox = { __host: stubHost };
  vm.createContext(sandbox);
  vm.runInContext(`${code}\n;globalThis.__result = __extension.default;`, sandbox, { filename: `${pkg}.js` });
  const exported = sandbox.__result;
  if (!exported || !Array.isArray(exported.sources)) throw new Error(`${pkg}: no default defineExtension(...) export`);
  return { api: exported.api, sources: exported.sources.map((_, index) => JSON.parse(exported.describe(index))) };
}

/** Copies a source's icon.png to dist/icon/<pkg>.png; returns its path relative to the index. */
async function copyIcon(extension) {
  const source = path.join(extension.dir, "icon.png");
  try {
    await stat(source);
  } catch {
    console.warn(`${extension.pkg}: no icon.png`);
    return undefined;
  }
  const relative = `icon/${extension.pkg}.png`;
  await mkdir(path.join(distDir, "icon"), { recursive: true });
  await copyFile(source, path.join(distDir, relative));
  return relative;
}

/** What a media bundle says about itself, loaded through the real prelude with a stub bridge. */
export function describeMedia(code, pkg, sourceId) {
  const stub = {
    apiLevel: MEDIA_API,
    http: (_request, callback) => callback("no network at build time", null),
    setTimer: () => 0,
    clearTimer: () => {},
    aes: () => JSON.stringify({ error: "no AES at build time" }),
    log: () => {},
  };
  return new LoadedMedia(code, { host: stub, sourceId, filename: `${pkg}.js` }).description;
}

/** Bundles one media source and returns its media.json entry. */
async function buildMediaExtension(extension, meta) {
  const outfile = path.join(distDir, `${extension.pkg}.js`);
  const upstream = meta.upstream ? ` Ported from ${meta.upstream.repo} ${meta.upstream.path} v${meta.upstream.version} (${meta.upstream.license}, (c) ${meta.upstream.author}).` : "";
  await esbuild.build({
    entryPoints: [path.join(extension.dir, "index.ts")],
    outfile,
    bundle: true,
    format: "iife",
    globalName: "__mediaExtension",
    target: "es2020",
    platform: "neutral",
    charset: "utf8",
    legalComments: "none",
    absWorkingDir: root,
    tsconfig: path.join(root, "tsconfig.json"),
    banner: { js: `// ${meta.name} ${meta.versionCode}, a media source (mediaApi ${MEDIA_API}).${upstream}` },
    logLevel: "warning",
  });
  await normalizeSourcePathComments(outfile);
  const code = await readFile(outfile);
  const description = describeMedia(code.toString("utf8"), extension.pkg, extension.name);
  if (description.format !== "sdk") throw new Error(`${extension.pkg}: the bundle does not export defineMediaExtension(...)`);
  const icon = await copyIcon(extension);
  return {
    name: meta.name,
    pkg: extension.pkg,
    kind: "media",
    mediaApi: MEDIA_API,
    type: meta.type,
    versionCode: meta.versionCode,
    versionName: `${MEDIA_API}.${meta.versionCode}`,
    lang: meta.lang,
    nsfw: Boolean(meta.nsfw),
    file: `${extension.pkg}.js`,
    sha256: createHash("sha256").update(code).digest("hex"),
    ...(icon ? { icon } : {}),
    id: extension.name,
    baseUrl: description.info.baseUrl,
    hasSettings: description.settings.length > 0,
  };
}

/** Bundles one extension and returns its index (or media.json) entry. */
export async function buildExtension(extension) {
  const meta = readMeta(extension);
  if (isMedia(meta)) return buildMediaExtension(extension, meta);
  const outfile = path.join(distDir, `${extension.pkg}.js`);
  await esbuild.build({
    entryPoints: [path.join(extension.dir, "index.ts")],
    outfile,
    bundle: true,
    format: "iife",
    globalName: "__extension",
    target: "es2020",
    platform: "neutral",
    charset: "utf8",
    legalComments: "none",
    absWorkingDir: root,
    // "@sdk" and "@sdk/themes/<name>" resolve through tsconfig.json's paths.
    tsconfig: path.join(root, "tsconfig.json"),
    banner: { js: `// ${meta.name} ${meta.versionCode}, ported from keiyoushi/extensions-source (Apache-2.0).` },
    logLevel: "warning",
  });
  await normalizeSourcePathComments(outfile);
  const code = await readFile(outfile);
  const { api, sources } = describeSources(code.toString("utf8"), extension.pkg);
  const icon = await copyIcon(extension);
  return {
    name: meta.name,
    pkg: extension.pkg,
    versionCode: meta.versionCode,
    versionName: `${api}.${meta.versionCode}`,
    lang: meta.lang,
    nsfw: Boolean(meta.nsfw),
    api,
    file: `${extension.pkg}.js`,
    sha256: createHash("sha256").update(code).digest("hex"),
    ...(icon ? { icon } : {}),
    sources: sources.map((source) => ({
      name: source.name,
      lang: source.lang,
      id: source.id ?? generateId(source.name, source.lang, source.versionId ?? 1),
      baseUrl: source.baseUrl,
    })),
  };
}

/**
 * Builds `only` (package names), or everything. A full build clears dist/ and writes
 * dist/index.json; a partial one only replaces those bundles.
 */
export async function build(only = [], { quiet = false } = {}) {
  const extensions = findExtensions().filter((extension) => only.length === 0 || only.includes(extension.pkg));
  const unknown = only.filter((pkg) => !extensions.some((extension) => extension.pkg === pkg));
  if (unknown.length) throw new Error(`Unknown extension(s): ${unknown.join(", ")}`);
  if (only.length === 0) await rm(distDir, { recursive: true, force: true });
  await mkdir(distDir, { recursive: true });
  const index = [];
  const media = [];
  for (const extension of extensions) {
    const entry = await buildExtension(extension);
    if (entry.kind === "media") {
      const meta = readMeta(extension);
      // A source marked broken is built and tested, but not offered to the apps.
      if (meta.broken) {
        if (!quiet) console.log(`built ${entry.pkg} v${entry.versionName} (media, not published: ${meta.broken})`);
        continue;
      }
      media.push(entry);
      if (!quiet) console.log(`built ${entry.pkg} v${entry.versionName} (media)`);
      continue;
    }
    index.push(entry);
    if (!quiet) console.log(`built ${entry.pkg} v${entry.versionName} (${entry.sources.length} source${entry.sources.length === 1 ? "" : "s"})`);
  }
  if (only.length === 0) {
    await writeFile(path.join(distDir, "index.json"), JSON.stringify(index, null, 2) + "\n");
    await writeFile(path.join(distDir, "media.json"), JSON.stringify(media, null, 2) + "\n");
    // The prelude the media scripts were built and tested against; the apps bundle the same file.
    await copyFile(PRELUDE_FILE, path.join(distDir, "media-prelude.js"));
    const novels = await buildNovels({ quiet });
    if (!quiet) console.log(`wrote dist/index.json with ${index.length} extension(s), dist/media.json with ${media.length} media source(s), and dist/novels.json with ${novels.length} novel source(s)`);
  }
  return Object.assign(index, { media });
}
