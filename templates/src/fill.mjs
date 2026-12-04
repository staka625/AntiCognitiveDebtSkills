#!/usr/bin/env node
// Embed page data into the MD3 stepper template safely.
// Usage: node fill.mjs <md3-stepper.html> <data.json> <out.html>
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const [tpl, dataPath, out] = process.argv.slice(2);
if (!out) { console.error("usage: node fill.mjs <md3-stepper.html> <data.json> <out.html>"); process.exit(2); }
const data = JSON.parse(await readFile(dataPath, "utf8"));
const errors = [];
if (!data.title) errors.push("title is required");
if (!Array.isArray(data.steps) || !data.steps.length) errors.push("steps[] is required");
const ids = new Set();
for (const [i, s] of (data.steps ?? []).entries()) {
  if (!s.title) errors.push(`steps[${i}].title is required`);
  for (const q of s.questions ?? []) {
    if (!q.id || ids.has(q.id)) errors.push(`steps[${i}] question id missing or duplicated: ${q.id}`); ids.add(q.id);
    if (!["single", "multi", "text"].includes(q.type)) errors.push(`question ${q.id}: type must be single|multi|text`);
    if (q.type !== "text" && !q.options?.length) errors.push(`question ${q.id}: options[] required for ${q.type}`);
    for (const v of q.correct ?? []) if (!q.options?.some((o) => o.value === v)) errors.push(`question ${q.id}: correct value "${v}" not in options`);
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
// Escape "<" so "</script>" or "<!--" inside strings cannot break out of the JSON block.
const json = JSON.stringify(data, null, 2).replace(/</g, "\\u003c");
const html = (await readFile(tpl, "utf8")).replace(
  /(<script type="application\/json" id="page-data">)[\s\S]*?(<\/script>)/, (_, a, b) => `${a}\n${json}\n${b}`);
await mkdir(dirname(out), { recursive: true });
await writeFile(out, html.replace(/<title>[^<]*<\/title>/, () => `<title>${data.title.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]))}</title>`));
console.log(`wrote ${out}`);
