// Builds configurable LNReader-format novel plugins and the novels.json repository Yorin reads.
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import * as esbuild from "esbuild";
import { distDir, root } from "./extensions.mjs";

const novelRoot = path.join(root, "src/novel");
const rawRoot = "https://raw.githubusercontent.com/harold0011/ext-index/repo";

async function discover() {
  const sources = [];
  const ids = new Set();
  for (const lang of await readdir(novelRoot)) {
    const langDir = path.join(novelRoot, lang);
    if (!(await stat(langDir)).isDirectory()) continue;
    for (const name of await readdir(langDir)) {
      const dir = path.join(langDir, name);
      if (!(await stat(dir)).isDirectory()) continue;
      try {
        const meta = JSON.parse(await readFile(path.join(dir, "novel.json"), "utf8"));
        if (!/^[A-Za-z][A-Za-z0-9]*$/.test(meta.id ?? "")) throw new Error(`${dir}/novel.json: id must be stable camelCase/alphanumeric`);
        if (ids.has(meta.id)) throw new Error(`Duplicate novel source id '${meta.id}'`);
        if (typeof meta.name !== "string" || !meta.name.trim()) throw new Error(`${dir}/novel.json: name is required`);
        if (typeof meta.lang !== "string" || !meta.lang.trim()) throw new Error(`${dir}/novel.json: lang is required`);
        if (!/^\d+\.\d+\.\d+$/.test(meta.version ?? "")) throw new Error(`${dir}/novel.json: version must be semantic x.y.z`);
        if (!/^https?:\/\//.test(meta.site ?? "")) throw new Error(`${dir}/novel.json: site must be absolute http(s)`);
        await stat(path.join(dir, "index.ts"));
        ids.add(meta.id);
        sources.push({ dir, meta });
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
      }
    }
  }
  return sources.sort((a, b) => a.meta.id.localeCompare(b.meta.id));
}
export async function buildNovels({ quiet = false } = {}) {
  const outDir = path.join(distDir, "novels");
  const iconDir = path.join(outDir, "icons");
  await mkdir(iconDir, { recursive: true });
  await copyFile(path.join(root, "assets/novel-source.svg"), path.join(iconDir, "novel-source.svg"));

  const manifest = [];
  for (const source of await discover()) {
    const file = `${source.meta.id}.js`;
    const icon = `${source.meta.id}.svg`;
    await copyFile(path.join(source.dir, "icon.svg"), path.join(iconDir, icon));
    await esbuild.build({
      entryPoints: [path.join(source.dir, "index.ts")],
      outfile: path.join(outDir, file),
      bundle: true,
      format: "cjs",
      platform: "neutral",
      target: "es2020",
      charset: "utf8",
      legalComments: "none",
      external: ["@libs/*", "cheerio", "htmlparser2", "dayjs", "urlencode", "@/types/*"],
      banner: { js: `// ${source.meta.name} ${source.meta.version}, an LNReader/Yorin novel plugin.` },
      logLevel: "warning",
    });
    manifest.push({
      id: source.meta.id,
      name: source.meta.name,
      site: source.meta.site,
      lang: source.meta.lang,
      version: source.meta.version,
      url: `${rawRoot}/novels/${file}`,
      iconUrl: `${rawRoot}/novels/icons/${icon}`,
      hasSettings: true,
    });
    if (!quiet) console.log(`built novel ${source.meta.id} v${source.meta.version}`);
  }
  await writeFile(path.join(distDir, "novels.json"), JSON.stringify(manifest, null, 2) + "\n");
  if (!quiet) console.log(`wrote dist/novels.json with ${manifest.length} novel source(s)`);
  return manifest;
}
