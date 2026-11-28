import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";

const base = (process.argv[2] || "").replace(/\/$/, "");
if (!base) { console.error("Pass your Lovable site URL"); process.exit(1); }

const skip = new Set(["node_modules", ".git", ".vercel", "dist", ".output"]);
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith(".asset.json")) out.push(p);
  }
  return out;
}

let ok = 0, failed = 0;
for (const file of walk(".")) {
  const { url } = JSON.parse(readFileSync(file, "utf8"));
  if (!url || !url.startsWith("/")) continue;
  const dest = join("public", url);
  if (existsSync(dest)) { ok++; continue; }
  try {
    const res = await fetch(base + url);
    if (!res.ok) throw new Error("HTTP " + res.status);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
    ok++; console.log("saved", url);
  } catch (e) {
    failed++; console.log("FAILED", url, String(e));
  }
}
console.log(`\nDone. ${ok} ok, ${failed} failed.`);
