#!/usr/bin/env node
// Validate the plugin: Agent Plugins v1 manifest, vendor-compat manifests, skills, scripts, generated templates.
import { readFile, readdir, stat } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const errors = [];
const err = (m) => errors.push(m);
const json = async (p) => { try { return JSON.parse(await readFile(join(root, p), "utf8")); } catch (e) { err(`${p}: ${e.message}`); return {}; } };
const exists = (p) => stat(join(root, p)).then(() => true, () => false);

// Agent Plugins v1.0 manifest (closed schema)
const SCHEMA = "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json";
const ALLOWED = ["$schema", "name", "version", "description", "author", "homepage", "repository", "license", "keywords", "extensions"];
const plugin = await json("plugin.json");
if (plugin.$schema !== SCHEMA) err(`plugin.json: $schema must be ${SCHEMA}`);
if (!plugin.name) err("plugin.json: name is required");
for (const k of Object.keys(plugin)) if (!ALLOWED.includes(k)) err(`plugin.json: unknown top-level field "${k}"`);

// Vendor-compat manifests must agree with the canonical one
const claude = await json(".claude-plugin/plugin.json");
for (const k of ["name", "version", "description", "license", "repository"]) if (claude[k] !== plugin[k]) err(`.claude-plugin/plugin.json: ${k} differs from plugin.json`);
for (const p of [".claude-plugin/marketplace.json", ".agents/plugins/marketplace.json"]) {
  const m = await json(p);
  if (!m.plugins?.some((x) => x.name === plugin.name)) err(`${p}: no entry for plugin "${plugin.name}"`);
}

// Skills (Agent Skills spec)
const skills = (await readdir(join(root, "skills"), { withFileTypes: true })).filter((d) => d.isDirectory()).map((d) => d.name);
for (const s of skills) {
  const p = `skills/${s}/SKILL.md`;
  if (!(await exists(p))) { err(`${p}: missing`); continue; }
  const text = await readFile(join(root, p), "utf8");
  const fm = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fm) { err(`${p}: missing frontmatter`); continue; }
  const field = (k) => fm[1].match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1].trim();
  const name = field("name"), desc = field("description");
  if (name !== s) err(`${p}: name "${name}" must equal directory "${s}"`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name ?? "") || name.length > 64) err(`${p}: invalid name`);
  if (!desc || desc.length > 1024) err(`${p}: description must be 1-1024 chars (${desc?.length ?? 0})`);
  for (const [, ref] of text.matchAll(/`((?:scripts|assets|references)\/[\w./-]+)`/g))
    if (!(await exists(`skills/${s}/${ref}`))) err(`${p}: references missing file ${ref}`);
}

// Script syntax
const walk = async (d) => (await readdir(join(root, d), { withFileTypes: true })).flatMap((e) => e.isDirectory() ? [] : [join(d, e.name)]);
for (const s of skills) for (const sub of ["scripts"]) {
  if (!(await exists(`skills/${s}/${sub}`))) continue;
  for (const f of await walk(`skills/${s}/${sub}`)) {
    try {
      if (/\.(m?js)$/.test(f)) execFileSync(process.execPath, ["--check", join(root, f)], { stdio: "pipe" });
      if (f.endsWith(".sh")) execFileSync("bash", ["-n", join(root, f)], { stdio: "pipe" });
    } catch (e) { err(`${f}: syntax error\n${e.stderr}`); }
  }
}

// Generated templates up to date
try { execFileSync(process.execPath, [join(root, "scripts/build.mjs"), "--check"], { stdio: "pipe" }); }
catch (e) { err(String(e.stderr || e.message).trim()); }

if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join("\n")); process.exit(1); }
console.log(`✓ plugin "${plugin.name}" v${plugin.version}: ${skills.length} skills (${skills.join(", ")})`);
