#!/usr/bin/env node
// Compose templates from templates/src and copy them into each skill's assets/ and scripts/.
// Usage: node scripts/build.mjs [--check]   (--check exits 1 if any generated file is out of date)
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = (f) => readFile(join(root, "templates/src", f), "utf8");
const include = async (text) => {
  for (const m of [...text.matchAll(/\/\*@include ([\w.-]+)\*\//g)]) { const body = (await src(m[1])).trimEnd(); text = text.replace(m[0], () => body); }
  return text;
};
const built = {
  "md3-doc.html": await include(await src("doc.html")),
  "md3-stepper.html": await include(await src("stepper.html")),
  "serve.mjs": await src("serve.mjs"),
  "fill.mjs": await src("fill.mjs"),
  "stepper-data.md": await src("stepper-data.md"),
  "resolve-output.mjs": await src("resolve-output.mjs"),
  "output-location.md": await src("output-location.md"),
};
const targets = {
  "templates/md3-doc.html": "md3-doc.html",
  "templates/md3-stepper.html": "md3-stepper.html",
  "skills/pfd-plan/assets/md3-doc.html": "md3-doc.html",
  "skills/wizardry/assets/md3-stepper.html": "md3-stepper.html",
  "skills/wizardry/scripts/serve.mjs": "serve.mjs",
  "skills/learn/assets/md3-stepper.html": "md3-stepper.html",
  "skills/learn/scripts/serve.mjs": "serve.mjs",
  "skills/guided-review/assets/md3-stepper.html": "md3-stepper.html",
  "skills/guided-review/scripts/serve.mjs": "serve.mjs",
  "skills/wizardry/scripts/fill.mjs": "fill.mjs",
  "skills/wizardry/references/stepper-data.md": "stepper-data.md",
  "skills/learn/scripts/fill.mjs": "fill.mjs",
  "skills/learn/references/stepper-data.md": "stepper-data.md",
  "skills/guided-review/scripts/fill.mjs": "fill.mjs",
  "skills/guided-review/references/stepper-data.md": "stepper-data.md",
  "skills/pfd-plan/scripts/resolve-output.mjs": "resolve-output.mjs",
  "skills/pfd-plan/references/output-location.md": "output-location.md",
  "skills/wizardry/scripts/resolve-output.mjs": "resolve-output.mjs",
  "skills/wizardry/references/output-location.md": "output-location.md",
  "skills/learn/scripts/resolve-output.mjs": "resolve-output.mjs",
  "skills/learn/references/output-location.md": "output-location.md",
  "skills/guided-review/scripts/resolve-output.mjs": "resolve-output.mjs",
  "skills/guided-review/references/output-location.md": "output-location.md",
};
const check = process.argv.includes("--check");
let stale = 0;
for (const [path, key] of Object.entries(targets)) {
  const abs = join(root, path);
  const cur = await readFile(abs, "utf8").catch(() => null);
  if (cur === built[key]) continue;
  if (check) { console.error(`out of date: ${path}`); stale++; continue; }
  await mkdir(dirname(abs), { recursive: true }); await writeFile(abs, built[key]); console.log(`wrote ${path}`);
}
if (check && stale) { console.error("run: node scripts/build.mjs"); process.exit(1); }
if (check) console.log("templates up to date");
