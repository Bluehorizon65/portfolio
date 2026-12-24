# Portfolio — Hisham Raihan

A static portfolio generated from one JSON file. No framework, no dependencies, no trackers.

```powershell
node build.mjs    # content/site.json + src/styles.css + assets/ → dist/
node check.mjs    # broken links, missing alt/size, one <h1>, meta tags, privacy leaks → exit 1 on failure
python -m http.server 8090 --directory dist   # preview at http://127.0.0.1:8090
```

## Editing
Everything visitors read is in `content/site.json`. To add a project, append to `projects` with `"publish": true`, add a screenshot to `assets/`, rebuild. No code changes.

Safety gates (enforced by `build.mjs` and re-checked by `check.mjs`):
- A link renders only with `"verified": true`. Flip it after you've opened the URL in a logged-out browser.
- Projects and experience render only with `"publish": true` (Wanderouz is off until its facts are confirmed).
- Email and resume download are hidden until `person.email.publish` / `person.resume.publish` are set to `true`. `*.pdf` is gitignored as a second guard. The email field is left empty in the repo until you decide to publish it.
- `check.mjs` fails the build if anything that looks like an Indian mobile number appears on a page.

## Open Graph image
`assets/og.png` (1200×630) is rendered from `src/og.html` with headless Edge:
```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --window-size=1200,630 --screenshot="$PWD\assets\og.png" "file:///$($PWD -replace '\\','/')/src/og.html"
```

## Deploy (free: GitHub Pages)
1. Create a public repo `portfolio` on GitHub (no README), then push (commands in the workspace README).
2. Create a personal access token with Pages write permission and add it as the repository Actions secret `PAGES_ENABLEMENT_TOKEN`. The `deploy` workflow uses it to enable GitHub Pages if needed, then builds, runs `check.mjs`, and publishes `dist/`.
3. The site appears at `https://bluehorizon65.github.io/portfolio/` (`site.url` in `site.json`). If you use another host or a custom domain, update `site.url` so the canonical and OG URLs are correct.

GitHub Pages is free for public repositories and needs no card. It's static hosting only, which is all this site needs.

## Design notes
Editorial rather than SaaS: warm paper, a serif display face from the system stack (no web-font download), one burnt-orange accent, and monospaced figures so measured numbers read as data. It supports light and dark themes, respects reduced motion, has a skip link and visible focus, sets image dimensions to avoid layout shift, and has no horizontal scroll at 375 px.
