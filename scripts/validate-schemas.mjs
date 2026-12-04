#!/usr/bin/env node
// Validate plugin.json against the official Agent Plugins 1.0.0 JSON Schemas.
// Usage: node scripts/validate-schemas.mjs <agent-plugins-spec checkout> <node_modules with ajv@8 + ajv-formats@3>
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const [spec, modules] = process.argv.slice(2);
if (!modules) { console.error("usage: node scripts/validate-schemas.mjs <spec-dir> <node_modules-dir>"); process.exit(2); }
const require = createRequire(join(modules, "noop.js"));
const Ajv2020 = require("ajv/dist/2020").default, addFormats = require("ajv-formats").default;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let failed = false;
for (const [schema, file] of [["plugin.schema.json", "plugin.json"]]) {
  const ajv = new Ajv2020({ strict: false, allErrors: true }); addFormats(ajv);
  const validate = ajv.compile(JSON.parse(readFileSync(join(spec, "schemas/1.0.0", schema), "utf8")));
  if (validate(JSON.parse(readFileSync(join(root, file), "utf8")))) console.log(`✓ ${file} conforms to Agent Plugins 1.0.0`);
  else { failed = true; console.error(`✗ ${file}\n${JSON.stringify(validate.errors, null, 2)}`); }
}
process.exit(failed ? 1 : 0);
