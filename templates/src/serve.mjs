#!/usr/bin/env node
// Serve one HTML page on localhost and collect the answers it POSTs to /submit.
// Usage: node serve.mjs <page.html> --out <answers.json> [--port 0] [--keep] [--no-open] [--timeout-min 120]
// Prints the URL, writes the answers JSON to --out, then exits (unless --keep). Zero dependencies.
import { createServer } from "node:http";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { spawn } from "node:child_process";

const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };
const has = (n) => args.includes(n);
const page = args.find((a, i) => !a.startsWith("--") && !(i > 0 && ["--out", "--port", "--timeout-min"].includes(args[i - 1])));
if (!page) { console.error("usage: node serve.mjs <page.html> --out <answers.json> [--port 0] [--keep] [--no-open]"); process.exit(2); }
const out = resolve(flag("--out", page.replace(/\.html?$/, "") + ".answers.json"));
const timeoutMin = Number(flag("--timeout-min", 120));

const server = createServer(async (req, res) => {
  try {
    if (req.method === "GET" && (req.url === "/" || req.url.startsWith("/?"))) {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(await readFile(page));
    }
    if (req.method === "POST" && req.url === "/submit") {
      let body = ""; for await (const c of req) { body += c; if (body.length > 5e6) throw new Error("too large"); }
      const json = JSON.parse(body);
      await mkdir(dirname(out), { recursive: true });
      await writeFile(out, JSON.stringify(json, null, 2) + "\n");
      res.writeHead(200, { "Content-Type": "application/json" }); res.end('{"ok":true}');
      console.log(`ANSWERS_WRITTEN ${out}`);
      if (!has("--keep")) setTimeout(() => process.exit(0), 300);
      return;
    }
    res.writeHead(404).end();
  } catch (e) { res.writeHead(400, { "Content-Type": "text/plain" }).end(String(e.message)); }
});
server.listen(Number(flag("--port", 0)), "127.0.0.1", () => {
  const url = `http://127.0.0.1:${server.address().port}/`;
  console.log(`SERVING ${url}`); console.log(`ANSWERS_FILE ${out}`);
  if (!has("--no-open")) {
    const cmd = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
    try { spawn(cmd[0], cmd[1], { stdio: "ignore", detached: true }).on("error", () => {}).unref(); } catch {}
  }
});
setTimeout(() => { console.error("TIMEOUT no answers received"); process.exit(3); }, timeoutMin * 60_000).unref();
