#!/usr/bin/env node
// Where files go: work in the agent's work folder (outside the repository); save into the repository only when the user says so.
//
//   node workspace.mjs temp <kind> [--base <dir>] create and print the work folder for <kind>
//                                                --base: the agent's own work folder (e.g. a session scratchpad);
//                                                without it, a per-repository folder under the OS temp directory
//   node workspace.mjs suggest <kind> [name]     JSON: candidate folders in the repository to save into
//   node workspace.mjs remember <kind> <dir>     remember the chosen folder in .anti-cognitive-debt.json (ask first)
//
// <kind>: plans | decisions | learning | wizard | reviews
// Run from the repository you are working on (or pass --cwd <repo>).
import { readFile, writeFile, readdir, mkdir, stat } from "node:fs/promises";
import { join, dirname, relative, resolve, basename, sep } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const CONFIG = ".anti-cognitive-debt.json";
const KINDS = ["plans", "decisions", "learning", "wizard", "reviews"];
const DOC_DIRS = ["docs", "doc", "documents", "documentation", "document"];          // case-insensitive
const SUBDIRS = {                                                                     // existing sub-folders that fit each kind
  plans: ["plans", "design", "designs", "specs", "spec", "rfcs", "rfc"],
  decisions: ["adr", "adrs", "decisions", "decision-records", "architecture/decisions"],
  learning: ["learning", "notes", "knowledge", "guides"],
  wizard: [], reviews: [],
};

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); if (i < 0) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
const cwdArg = flag("--cwd");
const baseArg = flag("--base");
const [cmd, kind, extra] = args;
const exists = (p) => stat(p).then(() => true, () => false);
const fail = (m) => { console.error(m); process.exit(2); };

if (!["temp", "suggest", "remember"].includes(cmd) || !KINDS.includes(kind))
  fail("usage: node workspace.mjs temp|suggest|remember <plans|decisions|learning|wizard|reviews> [dir] [--cwd <repo>]");

async function findRoot(start) {
  for (let d = resolve(start); ; d = dirname(d)) {
    if (await exists(join(d, ".git"))) return d;
    if (dirname(d) === d) return resolve(start);
  }
}
const root = await findRoot(cwdArg ?? process.cwd());
const here = dirname(fileURLToPath(import.meta.url));
if (!cwdArg && (here + sep).startsWith(root + sep))
  fail(`Run this from the repository you are working on (or pass --cwd <repo>), not from the skill folder: ${root}`);
const rel = (p) => relative(root, p).split(sep).join("/") || ".";
const readConfig = async () => JSON.parse(await readFile(join(root, CONFIG), "utf8").catch(() => "{}"));

// temp: the agent's work folder if given, else a per-repository folder under the OS temp directory
if (cmd === "temp") {
  const id = `${basename(root)}-${createHash("sha1").update(root).digest("hex").slice(0, 8)}`;
  if (baseArg && (resolve(baseArg) + sep).startsWith(root + sep)) fail(`--base must be outside the repository: ${resolve(baseArg)}`);
  const dir = baseArg ? join(resolve(baseArg), "anti-cognitive-debt", kind) : join(tmpdir(), "anti-cognitive-debt", id, kind);
  await mkdir(dir, { recursive: true });
  console.log(dir);
  process.exit(0);
}

// remember: store the user's choice so next time it is offered first
if (cmd === "remember") {
  if (!extra) fail("usage: node workspace.mjs remember <kind> <dir>");
  const cfg = await readConfig();
  cfg.save = { ...(cfg.save ?? {}), [kind]: rel(resolve(root, extra)) };
  await writeFile(join(root, CONFIG), JSON.stringify(cfg, null, 2) + "\n");
  console.log(JSON.stringify({ saved: CONFIG, kind, dir: cfg.save[kind] }, null, 2));
  process.exit(0);
}

// suggest: candidates that follow what the repository already has
const candidates = [];
const add = (path, why) => { if (!candidates.some((c) => c.path === path)) candidates.push({ path, why }); };
const cfg = await readConfig();
if (cfg.save?.[kind]) add(cfg.save[kind], `前回の保存先（${CONFIG}）`);

const top = await readdir(root, { withFileTypes: true }).catch(() => []);
const docDirs = top.filter((e) => e.isDirectory() && DOC_DIRS.includes(e.name.toLowerCase())).map((e) => e.name);
const caseLike = (ref, word) => /^[A-Z]/.test(ref) ? word.replace(/(^|[-/])([a-z])/g, (_, a, b) => a + b.toUpperCase()) : word;

for (const d of docDirs) {
  const subs = await readdir(join(root, d), { withFileTypes: true }).catch(() => []);
  const names = subs.filter((e) => e.isDirectory()).map((e) => e.name);
  for (const want of SUBDIRS[kind]) {
    const [first, ...rest] = want.split("/");
    const hit = names.find((n) => n.toLowerCase() === first);
    if (hit && (!rest.length || await exists(join(root, d, hit, ...rest)))) add(`${d}/${[hit, ...rest].join("/")}`, "既存のフォルダ");
  }
  if (SUBDIRS[kind].length) add(`${d}/${caseLike(d, SUBDIRS[kind][0])}`, `既存の ${d}/ の下に作る`);
  add(d, `既存の ${d}/ の直下`);
}
if (!docDirs.length) {
  const files = top.map((e) => e.name);
  const dotnet = files.some((n) => /\.(sln|slnx|csproj|fsproj|vbproj)$/i.test(n));
  const base = dotnet ? "Documents" : "docs";
  add(SUBDIRS[kind].length ? `${base}/${caseLike(base, SUBDIRS[kind][0])}` : base, dotnet ? ".NET でよく使う Documents/ を新しく作る" : "docs/ を新しく作る");
}
console.log(JSON.stringify({ kind, root, candidates, name: extra ?? null,
  note: "Repository instructions (AGENTS.md, CLAUDE.md, CONTRIBUTING.md) and the user's answer take precedence." }, null, 2));
