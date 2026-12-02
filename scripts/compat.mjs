// The Zangetsu compatibility suite: raw upstream provider scripts (test/compat/zangetsu/) run
// through media-prelude.js against their ports' fixtures and media cases.
//
//   npm run test:compat [-- <file|pkg> …] [--verbose]
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { readJSON, resolveExtension, root } from "./lib/extensions.mjs";
import { reportMediaEvents, runMediaCase } from "./lib/media-runner.mjs";

const { values: options, positionals } = parseArgs({ allowPositionals: true, options: { verbose: { type: "boolean", short: "v", default: false } } });
const dir = path.join(root, "test/compat/zangetsu");
const manifest = readJSON(path.join(dir, "compat.json"));
let passed = 0;
let failed = 0;
let skipped = 0;

for (const [file, entry] of Object.entries(manifest)) {
  if (positionals.length && !positionals.some((name) => file.startsWith(name) || entry.pkg === name || entry.pkg.endsWith(`.${name}`))) continue;
  const extension = resolveExtension(entry.pkg);
  const testsFile = path.join(extension.dir, "tests.json");
  if (!existsSync(testsFile)) throw new Error(`${entry.pkg} has no tests.json`);
  const spec = readJSON(testsFile);
  const code = readFileSync(path.join(dir, file), "utf8");
  const sourceId = file.replace(/\.js$/, "");
  for (const testCase of spec.media ?? []) {
    const label = `zangetsu/${file} on ${entry.pkg}: ${testCase.name}`;
    if (entry.skip?.[testCase.name]) {
      skipped++;
      console.log(`skip  ${label} (${entry.skip[testCase.name]})`);
      continue;
    }
    const { failures, events } = await runMediaCase({ code, filename: file, sourceId, directory: extension.dir, routes: spec.routes ?? [], testCase, rewrite: entry.rewrite });
    if (failures.length === 0) {
      passed++;
      console.log(`ok    ${label}`);
      continue;
    }
    failed++;
    console.log(`FAIL  ${label}`);
    for (const failure of failures) console.log(`        ${failure}`);
    for (const line of reportMediaEvents(events, options.verbose)) console.log(`        ${line}`);
  }
}

console.log(`\n${passed} passed, ${failed} failed, ${skipped} skipped`);
process.exitCode = failed > 0 ? 1 : 0;
