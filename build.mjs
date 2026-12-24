// Static site generator for the portfolio. Zero dependencies: `node build.mjs` → dist/
// Content lives in content/site.json. Gates enforced here, not by memory:
//   - links render only when verified: true
//   - projects / experience render only when publish: true
//   - email and resume render only when their publish flag is true
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(root, "content", "site.json"), "utf8"));
const out = join(root, "dist");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const live = (links = []) => links.filter((l) => l && l.verified && l.url);
const projects = data.projects.filter((p) => p.publish);
const { person, site } = data;
const themeVars = (t) => `--p-bg:${esc(t.bg)};--p-accent:${esc(t.accent)};--p-ink:${esc(t.ink)}`;

function linkList(links, cls = "links") {
  const ls = live(links);
  return ls.length ? `<ul class="${cls}">${ls.map((l) => `<li><a href="${esc(l.url)}" rel="noopener" target="_blank">${esc(l.label)}<span class="sr-only"> (opens in a new tab)</span></a></li>`).join("")}</ul>` : "";
}

function page({ title, description, base, path, body }) {
  const canonical = `${site.url}/${path}`;
  const resume = person.resume.publish && existsSync(join(root, person.resume.file))
    ? `<a class="nav-cta" href="${base}${esc(person.resume.file)}" download>Download résumé</a>` : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(site.url)}/${esc(site.og_image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='9' fill='%232f5bff'/><text x='16' y='22' font-family='Arial' font-weight='700' font-size='15' fill='white' text-anchor='middle'>HR</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;700;800&family=Figtree:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${base}styles.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="masthead">
  <a class="wordmark" href="${base}index.html"><span class="mono-badge" aria-hidden="true">HR</span>${esc(person.name)}</a>
  <nav aria-label="Primary">
    <a href="${base}index.html#work">Projects</a>
    <a href="${base}index.html#ml">ML work</a>
    <a href="${base}index.html#experience">Experience</a>
    <a href="${base}index.html#contact">Contact</a>
    ${resume}
  </nav>
</header>
<main id="main">
${body}
</main>
<footer class="foot">
  <p>Projects marked as independent are personal work, not affiliated with or endorsed by any company. Their demo data is generated or public.</p>
  <p>A static site built from one JSON file. No trackers, no cookies.</p>
</footer>
</body>
</html>
`;
}

function stackTiles() {
  // The memorable element: the three projects as a fanned stack, each in its own product colours.
  return `<div class="fan" aria-label="Projects">${projects.map((p, i) => `
    <a class="tile t${i}" href="work/${esc(p.slug)}.html" style="${themeVars(p.theme)}">
      <span class="tile-name">${esc(p.name)}</span>
      <span class="tile-line">${esc(p.tagline)}</span>
      ${p.image ? `<img src="${esc(p.image.src)}" alt="" width="1440" height="1000" decoding="async">` : ""}
    </a>`).join("")}</div>`;
}

function projectRow(p) {
  return `<article class="project" style="${themeVars(p.theme)}" aria-labelledby="p-${esc(p.slug)}">
  <a class="shot" href="work/${esc(p.slug)}.html" tabindex="-1" aria-hidden="true">${p.image ? `<img src="${esc(p.image.src)}" alt="" width="1440" height="1000" loading="lazy" decoding="async">` : ""}</a>
  <div class="project-text">
    <p class="kicker">${esc(p.tagline)}</p>
    <h3 id="p-${esc(p.slug)}">${esc(p.name)}</h3>
    <p>${esc(p.summary)}</p>
    <ul class="results">${p.results.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    <p class="stack">Built with ${p.stack.map(esc).join(", ")}</p>
    <div class="actions"><a class="btn" href="work/${esc(p.slug)}.html">Read how it works<span class="sr-only">: ${esc(p.name)}</span></a>${linkList(p.links, "links inline")}</div>
  </div>
</article>`;
}

function home() {
  const exp = data.experience.filter((e) => e.publish);
  const contactLinks = [...(person.email.publish ? [{ label: person.email.address, url: `mailto:${person.email.address}`, verified: true }] : []), ...person.links];
  const body = `
<section class="hero">
  <div class="hero-text">
    <p class="hello">${esc(person.greeting)}</p>
    <h1>${esc(person.headline)}</h1>
    <p class="lede">${esc(person.intro)}</p>
    <div class="hero-cta"><a class="btn big" href="#work">See the projects</a>${linkList(person.links.slice(0, 1), "links inline")}</div>
  </div>
  ${stackTiles()}
</section>

<section id="work" aria-labelledby="work-h">
  <h2 id="work-h">Projects</h2>
  <p class="section-intro">Three working systems, each built around a real problem in identity verification and fraud prevention. Every number below was measured, and each project says plainly what it doesn't do.</p>
  ${projects.map(projectRow).join("\n")}
</section>

<section id="ml" aria-labelledby="ml-h">
  <h2 id="ml-h">More machine-learning work</h2>
  <ul class="cards">${data.ml_work.map((m) => `<li><h3>${esc(m.title)}</h3><p>${esc(m.body)}</p>${m.link && m.link.verified ? `<a href="${esc(m.link.url)}" rel="noopener" target="_blank">${esc(m.link.label)}</a>` : ""}</li>`).join("")}</ul>
</section>

<section id="experience" aria-labelledby="exp-h" class="two-col">
  <div>
    <h2 id="exp-h">Experience</h2>
    <ol class="timeline">${exp.map((e) => `<li><h3>${esc(e.role)}, ${esc(e.org)}</h3><p class="when">${esc(e.dates)}</p><ul>${e.points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></li>`).join("")}</ol>
  </div>
  <div>
    <h2>Skills</h2>
    <dl class="skills">${data.skills.map((g) => `<div><dt>${esc(g.group)}</dt><dd>${g.items.map((i) => `<span>${esc(i)}</span>`).join("")}</dd></div>`).join("")}</dl>
  </div>
</section>

<section id="contact" aria-labelledby="contact-h" class="contact">
  <h2 id="contact-h">Hiring for backend or applied-ML work?</h2>
  <p>I'm looking for roles in India or remote where I can own features end to end. Let's talk.</p>
  ${linkList(contactLinks, "links big")}
</section>`;
  return page({ title: site.title, description: site.description, base: "", path: "", body });
}

function caseStudy(p) {
  const c = p.case_study;
  const body = `
<article class="case" style="${themeVars(p.theme)}">
  <header class="case-band">
    <p class="crumb"><a href="../index.html#work">All projects</a></p>
    <h1>${esc(p.name)}</h1>
    <p class="case-tag">${esc(p.tagline)}</p>
    <p class="case-sum">${esc(p.summary)}</p>
    ${linkList(p.links, "links inline on-band")}
    ${p.image ? `<img class="band-shot" src="../${esc(p.image.src)}" alt="${esc(p.image.alt)}" width="1440" height="1000" decoding="async">` : ""}
  </header>
  <div class="prose">
    <ul class="results big">${p.results.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
    <h2>The problem</h2><p>${esc(c.problem)}</p>
    <h2>My role</h2><p>${esc(c.role)}</p>
    <h2>How it works</h2>
    <ol class="flow">${c.flow.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
    <h2>Decisions and trade-offs</h2>
    ${c.decisions.map((d) => `<h3>${esc(d.title)}</h3><p>${esc(d.body)}</p>`).join("")}
    <h2>The hard part: ${esc(c.hard_problem.title.charAt(0).toLowerCase() + c.hard_problem.title.slice(1))}</h2><p>${esc(c.hard_problem.body)}</p>
    <h2>How it was tested</h2><p>${esc(c.testing)}</p>
    <h2>What it doesn't do</h2><p>${esc(c.limits)}</p>
    <p class="stack">Built with ${p.stack.map(esc).join(", ")}</p>
  </div>
</article>`;
  return page({ title: `${p.name}: ${p.tagline} · ${person.name}`, description: p.summary, base: "../", path: `work/${p.slug}.html`, body });
}

function notFound() {
  return page({ title: `Page not found · ${person.name}`, description: "Page not found.", base: "./", path: "404.html",
    body: `<section class="hero solo"><div class="hero-text"><h1>That page doesn't exist.</h1><div class="hero-cta"><a class="btn big" href="./index.html">Go to the home page</a></div></div></section>` });
}

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, "work"), { recursive: true });
cpSync(join(root, "src", "styles.css"), join(out, "styles.css"));
if (existsSync(join(root, "assets"))) cpSync(join(root, "assets"), join(out, "assets"), { recursive: true, filter: (src) => !(src.endsWith(".pdf") && !person.resume.publish) });
writeFileSync(join(out, "index.html"), home());
for (const p of projects) writeFileSync(join(out, "work", `${p.slug}.html`), caseStudy(p));
writeFileSync(join(out, "404.html"), notFound());
writeFileSync(join(out, ".nojekyll"), "");
console.log(`built ${projects.length + 2} pages → dist/`);
