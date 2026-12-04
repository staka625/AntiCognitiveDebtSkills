#!/usr/bin/env node
// Decide where this skill set writes its documents, following the repository's own conventions.
//
//   node resolve-output.mjs [--cwd <dir>]          print the decision as JSON
//   node resolve-output.mjs --save <dir> [--cwd]   store the choice in .anti-cognitive-debt.json
//
// Order: 1) .anti-cognitive-debt.json  2) an existing documentation folder  3) ask the user (status "ask").
import { readFile, writeFile, readdir, stat } from "node:fs/promises";
import { join, dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const CONFIG = ".anti-cognitive-debt.json";
const KINDS = ["plans", "decisions", "learning", "wizard", "reviews"];
const DOC_DIRS = ["docs", "doc", "documents", "documentation", "document", "docfx", "wiki"]; // matched case-insensitively

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
const exists = (p) => stat(p).then(() => true, () => false);

async function findRoot(start) {
  for (let d = resolve(start); ; d = dirname(d)) {
    if (await exists(join(d, ".git"))) return d;
    if (dirname(d) === d) return resolve(start);
  }
}
/** Follow the folder's casing style: "Documents" -> "Understanding/Plans", "docs" -> "understanding/plans". */
const styleOf = (name) => /^[A-Z]/.test(name) ? (s) => s[0].toUpperCase() + s.slice(1) : (s) => s;
function layout(root, docRoot) {
  const style = styleOf(docRoot.split("/").pop());
  const base = join(docRoot, style("understanding"));
  return { base, dirs: Object.fromEntries(KINDS.map((k) => [k, join(base, style(k))])) };
}
async function ecosystem(root) {
  const names = await readdir(root).catch(() => []);
  const has = (re) => names.some((n) => re.test(n));
  if (has(/\.(sln|slnx|csproj|fsproj|vbproj)$/i) || has(/^Directory\.Build\.props$/)) return { kind: ".NET", candidates: ["Documents", "docs"] };
  if (has(/^(pom\.xml|build\.gradle(\.kts)?)$/)) return { kind: "Java/Kotlin", candidates: ["docs", "src/site/markdown"] };
  if (has(/^package\.json$/)) return { kind: "JavaScript/TypeScript", candidates: ["docs"] };
  if (has(/^(pyproject\.toml|setup\.py)$/)) return { kind: "Python", candidates: ["docs"] };
  if (has(/^go\.mod$/)) return { kind: "Go", candidates: ["docs"] };
  if (has(/^Cargo\.toml$/)) return { kind: "Rust", candidates: ["docs"] };
  return { kind: "unknown", candidates: ["docs"] };
}

const root = await findRoot(flag("--cwd") ?? process.cwd());
// Guard: running from inside the installed skill would treat the plugin itself as the target repository.
const here = dirname(fileURLToPath(import.meta.url));
if (!flag("--cwd") && (here + sep).startsWith(root + sep)) {
  console.error(`Run this from the repository you are working on (or pass --cwd <repo>), not from the skill folder: ${root}`);
  process.exit(2);
}
const rel = (p) => relative(root, p) || ".";

// --save: remember the user's choice
if (flag("--save")) {
  const outputDir = rel(resolve(root, flag("--save")));
  const cfgPath = join(root, CONFIG);
  const cfg = JSON.parse(await readFile(cfgPath, "utf8").catch(() => "{}"));
  cfg.outputDir = outputDir;
  await writeFile(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
  console.log(JSON.stringify({ saved: rel(cfgPath), outputDir }, null, 2));
  process.exit(0);
}

let result;
// 1) explicit configuration
const cfgText = await readFile(join(root, CONFIG), "utf8").catch(() => null);
if (cfgText) {
  // outputDir is the folder that holds the documents (e.g. "Documents/Understanding"); kinds go one level below.
  const cfg = JSON.parse(cfgText);
  const base = cfg.outputDir ?? "docs/understanding";
  const style = styleOf(base.split("/").pop());
  const dirs = Object.fromEntries(KINDS.map((k) => [k, cfg.dirs?.[k] ?? join(base, style(k))]));
  result = { status: "configured", source: CONFIG, base, dirs };
} else {
  // 2) an existing documentation folder at the repository root
  const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
  const found = entries.filter((e) => e.isDirectory() && DOC_DIRS.includes(e.name.toLowerCase())).map((e) => e.name)
    .sort((a, b) => DOC_DIRS.indexOf(a.toLowerCase()) - DOC_DIRS.indexOf(b.toLowerCase()));
  const eco = await ecosystem(root);
  if (found.length === 1) {
    const { base, dirs } = layout(root, found[0]);
    result = { status: "detected", source: `existing folder "${found[0]}/"`, base, dirs };
  } else {
    // 3) nothing (or several) found: the agent asks once, then runs --save
    const options = (found.length ? found : eco.candidates).map((c) => layout(root, c).base);
    result = { status: "ask", ecosystem: eco.kind, foundDocFolders: found, candidates: options,
      reason: found.length ? "several documentation folders exist" : "no documentation folder found" };
  }
}
result.root = root;
result.config = CONFIG;
console.log(JSON.stringify(result, null, 2));
