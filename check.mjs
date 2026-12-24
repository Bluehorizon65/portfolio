// Post-build checks: `node check.mjs` (exit 1 on failure). Zero dependencies.
// Verifies every internal link and image resolves, images have alt text, one <h1> per page,
// required meta tags exist, no unverified/pending content leaked, and no private data appears.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, "dist");
const data = JSON.parse(readFileSync(join(root, "content", "site.json"), "utf8"));
const errors = [];

const pages = (function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".html") ? [p] : [];
  });
})(dist);

// Strings that must never reach the public site. Phone numbers are caught by pattern, so no real
// number ever needs to be written into this public file.
const forbidden = ["PENDING", "TODO", "localhost", "127.0.0.1"];
const PHONE = /(?:\+?91[\s-]?)?\b[6-9]\d{9}\b/;
if (!data.person.email.publish && data.person.email.address) forbidden.push(data.person.email.address);
for (const p of data.projects) for (const l of p.links) if (!l.verified && l.url) forbidden.push(`href="${l.url}"`);

for (const file of pages) {
  const html = readFileSync(file, "utf8");
  const rel = relative(dist, file);
  const count = (re) => (html.match(re) || []).length;
  if (count(/<h1[\s>]/g) !== 1) errors.push(`${rel}: expected exactly one <h1>`);
  for (const tag of ['<html lang="en"', 'name="description"', 'property="og:title"', 'property="og:image"', 'name="viewport"', "<title>"])
    if (!html.includes(tag)) errors.push(`${rel}: missing ${tag}`);
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="/.test(m[0])) errors.push(`${rel}: <img> without alt`);
    if (!/\bwidth="\d+"/.test(m[0]) || !/\bheight="\d+"/.test(m[0])) errors.push(`${rel}: <img> without width/height (layout shift)`);
  }
  for (const m of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const url = m[1];
    if (/^(https?:|mailto:|data:|#)/.test(url)) continue;
    const target = normalize(join(dirname(file), url.split("#")[0]));
    if (!existsSync(target)) errors.push(`${rel}: broken internal link ${url}`);
  }
  for (const s of forbidden) if (html.includes(s)) errors.push(`${rel}: contains forbidden text "${s}"`);
  if (PHONE.test(html.replace(/<[^>]+>/g, " "))) errors.push(`${rel}: contains what looks like a phone number`);
  if (/target="_blank"(?![^>]*rel="noopener)/.test(html.replace(/rel="noopener"\s+target="_blank"/g, ""))) errors.push(`${rel}: target=_blank without rel=noopener`);
}

if (!existsSync(join(dist, "assets", "og.png"))) errors.push("dist/assets/og.png missing (run the OG image step in README)");
if (!data.person.resume.publish && readdirSync(join(dist, "assets")).some((f) => f.endsWith(".pdf"))) errors.push("resume PDF published without approval");

if (errors.length) {
  console.error(errors.map((e) => `✗ ${e}`).join("\n"));
  process.exit(1);
}
console.log(`✓ ${pages.length} pages checked: links, images, headings, meta, privacy`);
