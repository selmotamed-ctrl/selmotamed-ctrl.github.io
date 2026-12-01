# selmotamed-ctrl.github.io

Salem Elmotamed's portfolio and résumé. **All content lives in one file, [`content/profile.json`](content/profile.json).** The site, the résumé page, the PDF and the machine-readable exports are generated from it.

```
content/profile.json ─► validate (Zod) ─► derive ─► dist/index.html          portfolio
                                                    dist/resume/              résumé (HTML)
                                                    dist/Salem-Elmotamed-Resume.pdf   ← "Download résumé"
                                                    dist/resume.json          JSON Resume export
                                                    dist/og.png, sitemap.xml, 404.html
```

## Edit content

1. Edit `content/profile.json`. Unknown keys, bad dates, broken cross-references (`work[].projectIds`), and non-https links fail the build with the exact JSON path.
2. Run `bun run dev` and open http://localhost:4321. The site reloads as you type. Type `p` + Enter in the terminal to regenerate the PDF.
3. Commit and push to `main`. GitHub Actions rebuilds, runs the quality gates and deploys.

Useful fields:
- `show: { site, resume }` on any project, job or education entry decides where it appears.
- `resumeBullets` on a project flow into the job that lists it in `projectIds`. `resumeBulletCap` limits how many a job shows.
- `tier: "flagship"` makes a project a full case study (max 2). It needs `caseStudy`, and `caseStudy.architecture.layers` drives the diagram.
- `ui.*` holds every label on the page, so no copy is hard-coded in templates.
- Hero stats such as `{ "derive": "years" }` are computed from the data, so they never go stale.

Inline formatting in text fields is limited to `**bold**`, `` `code` `` and `[text](https://…)`.

## Commands

| | |
|---|---|
| `bun install` | Install dependencies. Then run `bunx playwright install chromium` once for PDF rendering |
| `bun run dev` | Build, serve and live-reload |
| `bun run build` | Full build into `dist/`, including the PDF and OG image (about 1.5 s) |
| `bun run check` | Quality gates over `dist/`: PDF text layer, ligatures, pages, fonts, size budgets, public-safety scan, links, JSON-LD, axe (light and dark, 375 and 1280 px), no-JS render, 320 px overflow |
| `bun test` | Unit tests (escaping, markdown-lite, schema failures, derivations) |
| `bun run ci` | Typecheck, test, build and check: the same steps as CI |

`check` needs `pdftotext`, `pdfinfo` and `pdffonts` (the `poppler-utils` package).

## Keeping confidential details out

`check` scans every published file and the PDF text for generic leaks: private IPs, `.internal` hosts, keys and DSNs. It also checks a **private denylist** (client, provider and host names) that is never committed:

- locally: `.denylist.local` (gitignored), one term per line;
- in CI: the repository secret `CONTENT_DENYLIST`, with the same format.

## Deploy (one-time setup)

1. Go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
2. Add the secret `CONTENT_DENYLIST` under **Settings → Secrets and variables → Actions**.

The workflow is `.github/workflows/deploy.yml`. Pull requests build and check only, and upload the PDF as an artifact for review.

## Layout

```
content/profile.json     the only content file
src/schema.ts            Zod schema + cross-reference rules + content lint
src/derive.ts            computed stats, résumé bullet selection, overlap flags
src/site/**              portfolio templates (html`` tagged templates, auto-escaped)
src/resume/template.ts   ATS-first résumé template
src/export/jsonresume.ts JSON Resume export
src/styles/*.css         design tokens, components, sections, print, résumé
src/client/main.ts       progressive enhancement only (theme, filters, copy, nav)
scripts/build.ts         build orchestrator (two passes: résumé → PDF → site with PDF metadata)
scripts/pdf.ts, og.ts    headless Chromium renderers
scripts/check.ts         quality gates
PLAN.md                  design and implementation plan
```
