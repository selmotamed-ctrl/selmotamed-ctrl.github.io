# Portfolio v2: data-driven, neo-brutalist portfolio and a generated PDF résumé

| | |
|---|---|
| **Status** | **Implemented** 2026-12-01 (Phases 1–7). Phase 8 (content review with Salem) and the one-time Pages/secret setup are still open; see "Implementation notes" below |
| **Date** | 2026-12-01 |
| **Owner** | Salem Elmotamed |
| **Repo** | `selmotamed-ctrl/selmotamed-ctrl.github.io` (GitHub Pages user site) |
| **Current state** | One hand-written `index.html` (184 lines, inline CSS/JS, dark "glow" aesthetic, canvas particle hero) |

---

## Implementation notes (2026-12-01)

**Built:** everything in §4–§12. That covers:
- `bun run ci` (typecheck, 32 unit tests, build, 15 quality gates), which is green locally;
- a 2-page A4 PDF of about 61 KB;
- page weights: JS 0.8 KB gz, CSS 4.9 KB gz, HTML about 43 KB, fonts about 81 KB.

**Deliberate deviations from this plan:**

| Plan said | Built | Why |
|---|---|---|
| Palette `#FFFDF5` paper / `#0A0A0A` ink, orange stamps, blue diagrams | Pure `#FFF`/`#000`, highlighter yellow `#FFE600`, rubber-stamp red `#D4211B` for status stamps only, diagram core highlighted in yellow | The design review found cream and tinted black read as template defaults. The new palette comes from the subject: auditor's highlighter and rubber stamps on financial documents |
| Space Grotesk body + JetBrains Mono labels | **Archivo Black** display + **Archivo** body; JetBrains Mono only for real data (dates, case IDs) | One family across the site and the PDF; mono limited to data instead of decorating every label |
| Numbered "01 /" section eyebrows | Removed (`eyebrow` dropped from schema) | The sections are not a sequence |
| Index and skills grids | Ruled grid with **hatched blank cells** (ledger "Z-lines") and `grid-auto-flow: dense` | Featured cards spanning two columns left holes |
| Education/languages under the ledger | `<tfoot>` rows of the experience table | Column alignment and table semantics |
| Résumé headings letter-spaced; floated dates; `■` list markers | No letter-spacing; flex job header; bullets drawn as CSS boxes | The `pdftotext` gate showed "SUMMAR Y", dates detached from their jobs, and stray "■" lines. All three would hurt ATS parsing |
| Playwright on Node as a fallback | Not needed: Playwright 1.65 runs under Bun 1.4 | — |
| Neom start month (Q4) | Still `"2026"`; the build prints a lint warning until a month is set | Waiting on Salem |

**Defaults applied for §14:**
- Q1: NeomPay named.
- Q2: honesty lines included.
- Q3: both flagships `pre-production`.
- Q5: phone only on the PDF.
- Q6: A4.
- Q7: GitHub linked (`js-katana` is public).
- Q8: no custom domain.

The ⚠ ledger throughput figures were verified as measured (`03-ledger.md`: "Measured on the test host … 255 -> 628 posts/s").

---

## 0. TL;DR

1. **The content becomes data.** Everything about Salem (identity, projects, jobs, skills, metrics, résumé bullets) moves into one file, `content/profile.json`. A Zod schema validates it and fails the build on any mistake.
2. **The UI is a pure function of that data.** A small Bun build script (TypeScript, no framework) renders `profile.json` into:
   - a pre-rendered `index.html` (the portfolio);
   - `/resume/` (an HTML résumé);
   - **`Salem-Elmotamed-Resume.pdf`**, printed by headless Chromium from the résumé HTML;
   - `resume.json` in JSON Resume format, plus JSON-LD, a sitemap and an OG image.

   To change the site, you edit the JSON and push.
3. **The "Download résumé" button** is a plain `<a download>` to the PDF built from the same data on every deploy. The PDF has a real text layer (ATS-parsable), is one file for every browser, and needs no runtime JS. The button shows live metadata (pages, size, last-updated date) computed at build time.
4. **The redesign is modern neo-brutalist**:
   - paper background, ink text and 3px borders;
   - hard offset shadows and no rounded corners;
   - one loud accent (signal yellow);
   - Archivo Black display type, Space Grotesk body and JetBrains Mono labels;
   - "case file" project dossiers and a ledger-style experience table.

   It stays accessible (WCAG 2.2 AA) and fast (no canvas, under 5 KB of JS).
5. **New flagship work**:
   - the **Multi-Rail Payment Gateway** (`/home/salem/payment-gateway`);
   - the **Voucher & Bill-Payment Routing Platform** (`/home/salem/voucher-management-system`).

   Both get full case-study treatment, verified metrics and ATS-ready résumé bullets. All of it is filtered through public-safety rules (§6.4).
6. **Deployment**: a GitHub Actions workflow builds, runs QA gates (schema, PDF text extraction, a11y, links, a secret/denylist scan) and deploys to Pages.

---

## 1. Goals and non-goals

### Goals
| # | Goal | Measured by |
|---|---|---|
| G1 | One source of truth for all content | No content strings in templates; `grep` for any job title finds it only in `content/profile.json` |
| G2 | The UI renders from the data | Deleting a project from JSON removes it from the site, the résumé, the PDF and the JSON-LD after `bun run build` |
| G3 | A downloadable, ATS-friendly PDF résumé generated from the same data | `pdftotext` output contains every section heading, the name, email and all key skills; no ligature code points; at most 2 pages |
| G4 | A modern neo-brutalist redesign | Design tokens in §7 applied; visual review in light and dark at 375 / 768 / 1280 / 1920 px |
| G5 | Showcase the payment-gateway and voucher-system work | Two flagship case studies plus résumé bullets under the Neom role |
| G6 | Accessible and fast | axe-core: 0 serious or critical issues; Lighthouse at least 95 in all four categories; JS under 5 KB gzipped; no layout shift from fonts |
| G7 | Easy to maintain | `bun run dev` gives live reload; `bun run build` is one command; the README explains how to edit content in 5 lines |

### Non-goals (v1)
- No framework (React, Vue, Astro). The output is plain HTML/CSS with a sprinkle of JS.
- No CMS or admin UI. The JSON file is the CMS.
- No Arabic version in v1. The schema and CSS are ready for it (logical properties, `lang`/`dir`, see §13), but the content is out of scope.
- No client-side PDF generation library (pdfmake/jsPDF). Rationale in §3, D3.
- No blog.

---

## 2. Research summary (sources)

### 2.1 Neo-brutalism, done well
- **Defining traits:**
  - high contrast and flat, bold colour;
  - thick borders and hard single-colour offset shadows, with no blur and no gradients;
  - blocky layout and exposed structure;
  - bold display type.

  Source: NN/g, *Neobrutalism* (Apr 2025), https://www.nngroup.com/articles/neobrutalism/
- **What keeps it from looking ugly (NN/g):**
  - two or three bold colours at most;
  - generous whitespace (24–32px);
  - clear size hierarchy;
  - legible body fonts, with display faces reserved for headlines;
  - interactive elements that are obviously interactive.
- **Community kits agree on the tokens**: 2–3px borders, a `4px 4px 0` ink shadow, `border-radius: 0`, and a shadow that shrinks on hover and press while the element translates to match. Sources:
  - https://github.com/dev-snake/brutxui
  - https://designrevision.com/shadcn-themes/neobrutalist
  - https://neobrutalism.dev/
- **Reference sites:** gumroad.com, byooooob.com, cyanbanister.com, dodonut.com, sui.io/overflow (via NN/g).
- **Accessibility pitfalls:**
  - Bright-on-bright pairs fail contrast.
  - Borders and focus rings need **3:1 non-text contrast**: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
  - Motion must respect `prefers-reduced-motion`: https://www.w3.org/WAI/WCAG22/Techniques/css/C39.html
  - Auto-moving content needs pause controls: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide

  The plan's consequences: no marquee, no typing animation, no particle canvas.
- **Fonts:** a heavy display sans for headlines plus a mono for labels is the standard pairing. Space Grotesk and JetBrains Mono have matched x-heights: https://fontalternatives.com/pairings/jetbrains-mono-and-space-grotesk/

### 2.2 PDF generation options

| Option | ATS text layer | Verdict |
|---|---|---|
| `window.print()` + print CSS | Yes in Chrome; output varies by browser | Kept only as a secondary path on `/resume/` |
| html2pdf.js / html2canvas | **No.** It rasterises the page, so there is no text layer (https://www.nutrient.io/blog/how-to-convert-html-to-pdf-using-html2pdf/) | **Rejected** |
| jsPDF `.html()` | Buggy text loss (https://github.com/parallax/jsPDF/issues/3306) | Rejected |
| pdfmake 0.3.15 | Yes, but a second layout language, 880 KB, and no Arabic shaping | Fallback only |
| **Playwright/Puppeteer `page.pdf()` at build time** | Yes: Chrome's text layer, tagged PDF by default (https://pptr.dev/next/api/puppeteer.page.pdf/) | **Chosen** |
| JSON Resume `resumed` / RenderCV / Typst | Yes | Needs a second data format or theme ecosystem; not needed |

### 2.3 ATS rules applied to the résumé
- **Single column, with standard headings.** Use *Summary, Skills, Experience, Projects, Education*. Source: https://www.mycvcreator.com/blog/ats-friendly-resume-formatting-best-layout-fonts-sections
- **Type:** body 10–11pt, headings 13–16pt, real text only. Source: https://enhancv.com/blog/create-ATS-friendly-resume/
- **Ligatures (fi, fl, ff) can break keyword extraction**, so turn them off with `font-variant-ligatures: none`. Source: https://bugzilla.mozilla.org/show_bug.cgi?id=1810914
- **File name** `Salem-Elmotamed-Resume.pdf`, with no spaces. Source: https://resumeworded.com/resume-file-name-cover-letter-filename-key-advice
- **Length: two pages** suits about 7 years of relevant experience. Source: ResumeGo via https://www.cnbc.com/2018/12/19/resumego-hiring-managers-prefer-candidates-with-two-page-resumes.html; Jobscan disputes the method.

### 2.4 Data-driven static site
- **JSON Resume schema**: https://jsonresume.org/schema. We **export** to it rather than author in it. Our schema is richer (case studies, metrics, visibility flags), and exporting gives free compatibility with jsonresume tooling.
- **SEO:** Google renders JS, but "pre-rendering is still a great idea" and social and preview bots don't run JS (https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). So pre-render at build time rather than render client-side.
- **Structured data:** `ProfilePage` + `Person` per https://developers.google.com/search/docs/appearance/structured-data/profile-page

### 2.5 Platform constraints
- **GitHub Pages:**
  - 1 GB site limit;
  - custom Actions workflows avoid the 10 builds/hour limit;
  - deployment times out after 10 minutes, so cache Chromium;
  - no custom headers.

  Source: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- **Print CSS caveats** (Safari and Firefox flex pagination bugs, margin boxes being Chrome-only) are another reason to generate the PDF in CI with one engine. Source: https://web-platform-dx.github.io/web-features-explorer/features/page-setup
- **Local tooling** (verified): Bun 1.4.0, Node 26.13, Playwright Chromium (build 1248) cached, Google Chrome stable, `pdftotext`/`pdfinfo` (poppler).

---

## 3. Decisions

| ID | Decision | Alternatives rejected | Why |
|---|---|---|---|
| D1 | **Pre-render at build time** with a Bun/TS script; ship static HTML | Runtime client rendering from JSON; Astro/11ty | Content is in the HTML for crawlers and link previews, there's no flash of empty content, and the same render code produces the résumé. A framework is overkill for one page plus a résumé. |
| D2 | **Author `content/profile.json`** (custom schema, validated with **Zod 4**), and **export** JSON Resume | Author directly in JSON Resume | We need fields JSON Resume lacks: case studies, metrics, architecture layers, visibility flags, résumé-specific bullets. Zod is already Salem's stack in both repos. |
| D3 | **PDF via Playwright `page.pdf()` in CI** from `/resume/index.html` | pdfmake in the browser; html2pdf; `window.print()` | Real, tagged text layer; one layout language (HTML/CSS); identical file in every browser; Arabic-capable later; zero runtime cost. The user asked for the PDF to be "generated from my portfolio": it is generated from the same data and templates on every deploy. |
| D4 | **Download button = `<a href="/Salem-Elmotamed-Resume.pdf" download>`** with build-time metadata | A JS-generated blob | Works without JS, can be cached and crawled, and is instant. |
| D5 | **Templates are plain TS functions using a tagged `html` template that auto-escapes** | lit-html, JSX, Handlebars | No dependencies; XSS-safe by default; runs at build time in Bun. |
| D6 | **Deploy with GitHub Actions** (`upload-pages-artifact` + `deploy-pages`); `dist/` is gitignored | Committing built files | Keeps the repo clean, guarantees the PDF always matches the data, and allows QA gates. |
| D7 | **Self-host fonts** from `@fontsource/*` (woff2, latin subset) | Google Fonts CDN | Chromium must have the fonts loaded deterministically when printing the PDF; avoids a third-party request; better privacy and performance. |
| D8 | **Light ("paper") theme is the default**, with a full dark theme via toggle and `prefers-color-scheme` | Dark-only, as today | Brutalism reads best ink-on-paper; dark mode stays for preference. |
| D9 | **Remove the particle canvas, typing effect and count-up animation** | Keep them | Motion conflicts with the brutalist static aesthetic and WCAG 2.2.2; it also cuts JS by about 90%. |
| D10 | **Computed stats** (years of experience, number of languages, number of companies) are derived from the data | Hard-coded numbers | The current site's hard-coded stats are already stale ("6+ years" vs 7+ since Apr 2019; "9 teams" vs 8 listed; "11 languages" vs 10 chips). |

---

## 4. Target architecture

### 4.1 Data flow

```
content/profile.json ──► src/schema.ts (Zod parse, cross-ref checks) ──► src/derive.ts (computed fields)
                                                                              │
                     ┌────────────────────────────┬───────────────────────────┼─────────────────────────┐
                     ▼                            ▼                           ▼                         ▼
          src/site/** templates        src/resume/template.ts      src/export/jsonresume.ts   src/site/jsonld.ts
                     │                            │                           │                         │
                     ▼                            ▼                           ▼                         │
              dist/index.html            dist/resume/index.html        dist/resume.json      (inlined in index.html)
                                                  │
                                       scripts/pdf.ts (Playwright)
                                                  ▼
                                   dist/Salem-Elmotamed-Resume.pdf ──► pdfinfo (pages, size)
                                                                          │
                                   second render pass injects PDF meta ◄──┘  (button label: "PDF · 2 pp · 104 KB")
```

**Two-pass build.** The download button shows the PDF's page count and size, but the PDF exists only after the résumé HTML is rendered. So the build goes:
1. Render the résumé HTML.
2. Print the PDF.
3. Read its stats.
4. Render the site with those stats.

The résumé HTML never depends on the site HTML, so there's no cycle.

### 4.2 Repository layout

```
porfolio/
├── content/
│   └── profile.json             # ← SINGLE SOURCE OF TRUTH (the only file edited for content changes)
├── src/
│   ├── schema.ts                # Zod schema + inferred TS types + cross-reference refinements
│   ├── load.ts                  # read → parse → validate → derive; pretty error output
│   ├── derive.ts                # computed stats, sorted lists, résumé selections
│   ├── lib/
│   │   ├── html.ts              # html`` tagged template, escape(), raw(), join()
│   │   ├── md.ts                # inline markdown-lite: **bold**, `code`, [text](url) → safe HTML
│   │   ├── dates.ts             # "2025-05" → "May 2025", ranges, durations, "Present"
│   │   └── slug.ts
│   ├── site/
│   │   ├── page.ts              # <html>, <head> (meta, OG, preload, JSON-LD, theme bootstrap), body shell
│   │   ├── jsonld.ts            # ProfilePage + Person
│   │   └── sections/
│   │       ├── nav.ts
│   │       ├── hero.ts
│   │       ├── flagship.ts      # case-file dossier (payment gateway, voucher platform)
│   │       ├── architecture.ts  # layered architecture diagram rendered from data
│   │       ├── work-grid.ts     # other projects + filter chips
│   │       ├── experience.ts    # ledger table
│   │       ├── skills.ts
│   │       ├── contact.ts
│   │       └── footer.ts
│   ├── resume/
│   │   └── template.ts          # résumé HTML (single column, ATS-first)
│   ├── export/
│   │   └── jsonresume.ts        # profile → JSON Resume v1 object
│   ├── styles/
│   │   ├── tokens.css           # design tokens (light + dark)
│   │   ├── base.css             # reset, typography, focus, reduced motion
│   │   ├── components.css       # .box, .btn, .chip, .tile, .stamp, .rule, .ledger …
│   │   ├── sections.css
│   │   ├── print.css            # printing the portfolio page itself
│   │   └── resume.css           # résumé page (screen + @page print)
│   └── client/
│       └── main.ts              # progressive enhancement only (< 5 KB gz)
├── static/
│   ├── favicon.svg
│   ├── robots.txt
│   └── 404.html                 # (or generated)
├── scripts/
│   ├── build.ts                 # orchestrator (see §9)
│   ├── pdf.ts                   # Playwright: resume/index.html → PDF
│   ├── og.ts                    # Playwright: og template → 1200×630 PNG
│   ├── dev.ts                   # watch + rebuild + static server with live reload
│   └── check.ts                 # QA gates (see §11)
├── tests/
│   ├── schema.test.ts           # bad fixtures must fail; real profile must pass
│   ├── html.test.ts             # escaping, md-lite
│   ├── derive.test.ts           # computed stats, date math
│   └── fixtures/
├── .github/workflows/deploy.yml
├── .gitignore                   # dist/, node_modules/, .denylist.local
├── package.json · bun.lock · tsconfig.json
├── README.md                    # how to edit content / build / deploy
└── PLAN.md                      # this file
```

The old `index.html` is deleted in Phase 1; git history keeps it.

### 4.3 Dependencies (pin exact versions at implementation time)

| Package | Kind | Purpose |
|---|---|---|
| `zod` (4.x) | runtime (build) | Schema validation |
| `playwright` | dev | PDF and OG rendering, a11y checks. Match the browser build already cached (`chromium-1248`) or run `bunx playwright install chromium` |
| `@axe-core/playwright` | dev | Accessibility gate |
| `@fontsource/archivo-black`, `@fontsource/space-grotesk`, `@fontsource/jetbrains-mono`, `@fontsource/archivo` | dev | Self-hosted woff2 fonts (latin subset copied into `dist/fonts`) |
| `@types/bun`, `typescript` | dev | Types |

No other runtime dependencies. Bun's built-in bundler (`Bun.build`) minifies `client/main.ts` and the CSS.

> **Risk note:** if Playwright misbehaves under Bun, run `scripts/pdf.ts` and `scripts/og.ts` with `node` instead (Node 26 strips TS types natively). `build.ts` calls them as subprocesses, so the swap is one line.

---

## 5. Content model (`content/profile.json`)

### 5.1 Principles
- **Write facts once, and reference them everywhere.** Jobs reference projects by `id`; résumé bullets live next to the project they describe.
- **Every item declares where it appears** (`show: { site, resume }`), so the résumé can be tighter than the site.
- **Two lengths of copy.** `summary` and `highlights` are long-form for the site; `resumeBullets` are terse action–result lines for the PDF.
- **Metrics are structured** (`value`, `label`, optional `note`), so the UI can render them as tiles and the build can check them.
- **Inline formatting** is limited to markdown-lite: `**bold**`, `` `code` `` and `[text](url)`. Nothing else, so the content can't break layout or inject HTML.
- **Order is explicit** (`order` numbers), not implied by array position, so drafts can be reordered safely.

### 5.2 Schema (TypeScript view; implemented in Zod in `src/schema.ts`)

```ts
type YearMonth = `${number}-${number}`;               // "2025-05"; validated by regex ^\d{4}-(0[1-9]|1[0-2])$
type Show = { site: boolean; resume: boolean };
type Link = { label: string; url: string; kind?: "web" | "repo" | "demo" | "docs" };
type Metric = { value: string; label: string; note?: string };   // value is a string: "1,150+", "32/32", "~2,085/s"

interface Profile {
  meta: {
    siteUrl: string;                  // "https://selmotamed-ctrl.github.io"
    resumeFileName: string;           // "Salem-Elmotamed-Resume.pdf" (validated: no spaces)
    lang: "en";
    careerStart: YearMonth;           // "2019-04" → derives "7+ years"
    ogTagline?: string;
  };
  basics: {
    name: string; givenName: string; familyName: string;
    headline: string;                 // "Senior Full Stack Engineer"
    altHeadlines: string[];           // shown as stacked "stamps" in hero (no typing animation)
    availability?: { open: boolean; text: string };   // "Open to Full Stack roles"
    location: { city: string; country: string; countryCode: string };
    email: string; phone?: string;
    showPhone: Show;                  // allows phone on PDF but not on public site
    profiles: Array<{ network: "LinkedIn" | "GitHub" | string; username: string; url: string }>;
    summary: { site: string; resume: string };       // site = 2–3 sentences, résumé = 3 lines max
  };
  projects: Project[];
  work: Work[];
  education: Education[];
  skills: SkillGroup[];
  languages?: Array<{ language: string; fluency: string }>;  // Arabic (native), English (professional)
  contact: { heading: string; text: string };
}

interface Project {
  id: string;                         // kebab-case, unique; referenced by Work.projectIds
  order: number;
  tier: "flagship" | "featured" | "standard";      // flagship → full case-file dossier
  title: string;
  org?: string;                       // "NeomPay"
  period?: { start: YearMonth; end?: YearMonth | "present" };
  status?: "production" | "pilot" | "pre-production" | "open-source" | "delivered" | "design";
  icon?: string;                      // short glyph/emoji OR svg id; brutal UI uses mono "PRJ-01" ids instead
  tags: string[];                     // filter categories: "fintech" | "platform" | "embedded" | "open-source" | "architecture"
  stack: string[];
  summary: string;                    // 1–3 sentences (site card)
  caseStudy?: {                       // required when tier === "flagship"
    problem: string;
    approach: string[];               // 3–6 paragraphs/bullets
    outcome: string;
    highlights: Array<{ title: string; text: string }>;  // 4–8 "spec" blocks
    metrics: Metric[];                // 4–8 tiles
    architecture?: { layers: Array<{ label: string; nodes: Array<{ name: string; detail?: string }> }> };
    role?: string;                    // "Architect & lead engineer"
    honesty?: string;                 // e.g. "AI-assisted implementation under my architecture, with full verification gates"
  };
  resumeBullets: string[];            // 0–6 terse bullets (used under the linked Work entry, or under Projects)
  links?: Link[];
  show: Show;
}

interface Work {
  id: string; order: number;
  org: string; role: string;
  start: YearMonth; end: YearMonth | "present";
  location?: string; type?: "full-time" | "contract" | "part-time" | "freelance";
  summary?: string;                   // one line for the ledger table
  highlights: string[];               // site bullets
  resumeBullets: string[];            // own bullets; PLUS bullets pulled from projectIds (see derive)
  projectIds: string[];               // ← cross-reference, validated
  show: Show;
}

interface Education { institution: string; area: string; studyType: string; start: YearMonth; end: YearMonth; show: Show }
interface SkillGroup { id: string; label: string; order: number; items: string[]; resume: boolean }
```

**Cross-reference refinements** (Zod `superRefine`; each fails the build with a path-specific message):
- Every `work[].projectIds[]` exists in `projects[].id`. Ids are unique.
- `tier === "flagship"` requires `caseStudy` with ≥4 metrics and ≥4 highlights.
- `end ≥ start`; no future `start` dates.
- `resumeFileName` matches `^[A-Za-z0-9-]+\.pdf$`.
- All URLs are `https:` (or `mailto:` / `tel:`).
- Résumé bullet hygiene:
  - each bullet is ≤ 220 characters;
  - it starts with a capitalised verb;
  - it doesn't end with a period. Lint warning only, not an error.
- At most 2 flagship projects. Plus a soft budget: the estimated résumé word count must stay ≤ 900 (warning).

### 5.3 Derived data (`src/derive.ts`)
| Derived | Rule | Today's value |
|---|---|---|
| `yearsExperience` | floor of the years since `meta.careerStart`, rendered "N+" | 7+ |
| `languageCount` | `skills.find(id==="languages").items.length` | 10 |
| `companyCount` | count of unique `work[].org` with `show.site` | 8 |
| `projectCount` | count of projects with `show.site` | 12 |
| `work[].resumeBullets*` | own bullets plus the linked projects' `resumeBullets` (project order), deduped, capped at 6 for the current role and 3 for older roles | — |
| `buildInfo` | ISO date, short git SHA (`git rev-parse --short HEAD` or `GITHUB_SHA`) | footer |
| `pdfInfo` | pages, bytes, from `pdfinfo` after pass 1 | download button |

---

## 6. Content

### 6.1 Migration of existing content (with corrections)

| Old site item | Action |
|---|---|
| Hero stats "6+ years / 11 languages / 9 teams" | **Replace with computed values** (D10): 7+ years, 10 languages, 8 companies. Or keep "11" by splitting C and C++ — Salem's call. |
| "Payment Gateway Platform · NeomPay" card | **Becomes flagship case study #1**, fully rewritten (§6.2) |
| "Voucher Provider System" card ("five auth methods") | **Becomes flagship case study #2**. Correct to **six** auth methods (verified in repo, §6.3) |
| "Treasury-Rooted Double-Entry Ledger", "Loyalty & Rewards Engine" | Keep as `featured` projects linked to the Neom job |
| Saraf, Elhelga, Textly, JS-Katana, RFID+DSL, Robotics, TPA | Keep as `standard` projects with the copy unchanged (light edit for consistency) |
| Experience timeline (8 jobs) | Move to `work[]` and add `projectIds` |
| Neom dates "2026 — Present" | **Needs a start month** from Salem (see §14 Q4) |
| Education line | Move to `education[]` |
| Skills groups (6) | Move to `skills[]`. Add the new tech actually used: **Rust (ntex, tokio, sqlx), Prisma 7, Zod, PostgreSQL 18, PgBouncer, Valkey, MariaDB, Playwright, mTLS/PKI, nftables** |
| Contact (email, LinkedIn, phone) | Move to `basics`. Phone: keep on the PDF and ask about the public site (§14 Q5) |

### 6.2 Flagship #1: Multi-Rail Payment Gateway (draft copy; facts verified in repo)

> Sources (internal, not published): `payment-gateway/README.md`; `project-design/parts/01-core-back/03-ledger.md`, `02-engine.md` and `04-governance-compliance.md`; `backend-rs/PARITY.md`, `backend-rs/IMPLEMENTATION_TRACKER.md`; `uat-studio/README.md`; `tests/README.md`; `DECISIONS.md` (ADR-0004, ADR-0007).
>
> Git: 245 commits from 2026-10-25 to 2026-12-01. Salem has about 83% of the commits; the first commit imported about 78k lines of earlier work.

- **id** `payment-gateway` · **tier** flagship · **org** NeomPay · **status** `pre-production`
  - Not deployed to production yet, per ADR-0004. Never claim traffic or volume.
- **title:** Multi-Rail Payment Gateway
- **summary:** A payment gateway and payment-links platform that connects merchants to 20 regional payment rails (wallets, OTP-pull, QR, card redirect and embedded card) through one private core that owns a sharded double-entry ledger, with mTLS-isolated portals for merchants, payers and internal operations.
- **problem:**
  - Every regional payment provider has its own protocol, auth scheme and failure modes.
  - Merchants need one API and one checkout.
  - Finance and compliance need every unit of money to be traceable, every sensitive action approved by a second person, and no ambiguous payment ever retried blindly.
- **approach**, as `highlights`:
  1. **Private core, isolated edges.**
     - Only `core` touches PostgreSQL 18 and the ledger.
     - The admin, merchant and checkout backends are mTLS 1.3 clients with one pinned certificate identity each; they never hold database credentials or keys.
  2. **Rails as data, not code.**
     - Gateways are declared as flows, steps and status rules behind a six-method contract, with a closed library of 39 transform operations and no `eval`.
     - A payment counts as successful only when five facts match: status, reference, amount, currency and environment.
     - Once a money-moving step has started, an ambiguous outcome becomes `UNKNOWN` and is never retried blindly.
     - A gateway version must pass 12 go-live gates.
  3. **A sharded, append-only double-entry ledger.**
     - 17 posting scenarios across 11 account types; posting is idempotent on `(refType, refId)`.
     - Hot-account shards with gapless per-shard sequences and deterministic lock ordering.
     - Verified checkpoints, and a 60-second invariant monitor at O(shards) cost.
     - Append-only, enforced by database triggers.
  4. **Compliance built into the payment path.**
     - A 22-stage guard runs inside the attempt transaction.
     - Sanctions screening with Arabic name normalisation; 7 AML rule types, including structuring detection in a single SQL aggregate.
     - Redis/Valkey velocity counters; AML holds escrowed in the ledger.
     - Maker-checker enforced in both the service and the database, with role-scoped checkers and expiring approvals.
  5. **Hardened outbound calls.**
     - HTTPS-only, an exact host allowlist, DNS resolved once and pinned, no redirects, response caps.
     - Ten auth methods, including mTLS and HMAC request signing.
  6. **TypeScript → Rust port with byte-level parity.**
     - 30 crates and 9 binaries (ntex, tokio, sqlx, rustls; `#![forbid(unsafe_code)]`).
     - 1,154 routes ported; 1,311 golden-vector cases generated from the TypeScript implementation.
     - 5,092 Rust tests passing, and a 32/32 live-shadow run of the release binaries, which caught two real path-parsing bugs.
  7. **Verification at every layer.**
     - An emulator for all 20 rails, with chaos scenarios.
     - A 1,260-case ledger matrix, a 10,000-iteration money fuzzer and a 1,000-concurrent-confirm test.
     - 16 security-regression suites.
     - A story-driven UAT Studio: 16 acts, 442 checks, and a TypeScript-vs-Rust parity comparator.
  8. **Operations.**
     - A multi-host deploy engine with internal PKI and nftables.
     - Signed, reproducible releases with zero-downtime handoff.
     - Backups validated with live PostgreSQL 18 point-in-time recovery.
- **metrics** (tiles):

  | Value | Label |
  |---|---|
  | 20 | payment rails |
  | 1,150+ | API routes |
  | 123 | data models |
  | 25k+ | test executions per run |
  | 1,311 | Rust parity vectors |
  | 32/32 | live-shadow checks |
  | 2.5× | ledger posting throughput (raw-SQL path, single thread) |
  | 28 | background workers |

- **architecture layers:**

  | Layer | Nodes |
  |---|---|
  | Portals | Merchant · Checkout (EN/AR, RTL) · Admin/Back-office · Android Guide app |
  | Edge (mTLS 1.3) | merchant-back · checkout-back · admin-back |
  | Core | Ledger · Rail engine · Governance/AML · Vault/KMS · 28 workers |
  | Data | PostgreSQL 18 (+ replicas, PgBouncer) · append-only audit DB · Valkey (non-authoritative) · object storage |
  | Rails | 20 regional providers · Fake-Rails emulator |

- **stack:** TypeScript, Bun, Express 5, Prisma 7, Zod 4, PostgreSQL 18, PgBouncer, Valkey/Redis, Vue 3.6 (Vapor), Rust (ntex, tokio, sqlx, rustls), Playwright, Vitest, nginx, systemd.
- **role:** "Architect and lead engineer (about 83% of commits)"
- **honesty line** (pending Q2):
  > "The Rust port was produced with AI coding agents working under my architecture and specs; I gated every change on compile, lint, golden-vector parity and full test runs."
- **resumeBullets:**
  1. Architected a multi-rail payment gateway: a private core owning PostgreSQL 18 and the ledger, plus three mTLS-isolated edge services, integrating 20 regional payment rails through one data-driven flow engine (39-op transform library, no `eval`)
  2. Built a sharded, append-only double-entry ledger with idempotent posting, gapless per-shard sequences, verified checkpoints and a 60-second invariant monitor; a raw-SQL posting path raised throughput about 2.5×
  3. Embedded compliance in the payment path: a 22-stage guard with sanctions screening (Arabic name normalisation), 7 AML rule types, Redis velocity limits, ledger-escrowed holds and database-enforced maker-checker approvals
  4. Led a TypeScript-to-Rust port (ntex, tokio, sqlx; 30 crates): 1,154 routes ported, 1,311 byte-level parity vectors, 5,092 passing tests and a 32/32 live-shadow run of the release binaries
  5. Built the verification stack: an emulator for 20 rails with chaos scenarios, a 10k-iteration money fuzzer, 16 security-regression suites and a 442-check story-driven UAT studio

> ⚠ **Verify before publishing:** the 255 → 628 posts/s (≈2.5×) and ≈2,085 posts/s with 8 workers figures come from the ledger design doc. Confirm they are measured, not targets. Rust performance is **not** benchmarked (`BENCHMARKS.md` TODO), so claim no Rust speed-up.

### 6.3 Flagship #2: Voucher & Bill-Payment Routing Platform (draft copy; facts verified in repo)

> Sources (internal, not published): `voucher-management-system/design/Voucher Management System — Unified System Design.md` (§7.8, §10, §16, Appendix A) and `CATALOG_AI_PROGRESS.md`; `CHANGELOG.md`; `SECURITY.md`; `back/tests/purchases.test.ts`; `e2e/`; `scripts/`.
>
> Git: 19 commits from 2026-10-22 to 2026-11-26. Salem is the sole author. Design docs predate the repo. The backend and frontend started from an in-house template, so don't claim the line count as greenfield.

- **id** `voucher-platform` · **tier** flagship · **org** NeomPay · **status** `pilot` / `pre-production` (confirm, Q3)
- **title:** Voucher & Bill-Payment Routing Platform
- **summary:** A fulfilment and routing layer for digital vouchers and bill payments. Client apps call one API, and the platform picks the cheapest eligible supplier, runs that supplier's purchase protocol, extracts the voucher and stores it encrypted, all without ever risking a double purchase.
- **problem:**
  - Every supplier has a different API, auth scheme and failure semantics.
  - A naive retry after a timeout can buy the same voucher twice, and that is worse than a delayed answer.
- **approach**, as `highlights`:
  1. **Suppliers as configuration.**
     - Per-supplier auth, an ordered query stack (10 parameter types), success checks and extraction selectors.
     - Onboarding a supplier needs no code.
  2. **Six auth methods**, including RFC 9421-style **ECDSA P-256 HTTP message signatures** with optional response verification, plus single-flight, jittered token refresh.
  3. **Best-price routing the client can't game.**
     - Offers are ranked by price, then admin priority.
     - Clients receive an opaque HMAC-signed `product_key` and never choose the supplier.
  4. **Double-purchase-safe purchasing.**
     - A unique `(token, Idempotency-Key)`, with a PENDING row written before any supplier call.
     - Concurrent duplicates replay the original.
     - Fallback happens *only* when a failure provably happened before the supplier acted.
     - Timeouts, 5xx responses and later-step failures become `UNKNOWN`, which only a super-admin can resolve, with an audit record.
  5. **"Bring your own AI" catalog curation.**
     - The server never calls a model.
     - The platform exports a content-addressed, redacted snapshot plus a prompt kit generated from the live Zod schema. Any external AI returns a spec.
     - Five validation layers check it, the L3 asset layer including SSRF-safe fetching, SVG sanitising and zip-bomb guards.
     - A three-way-merge planner produces a plan that a human applies in one transaction, with undo.
  6. **Security.**
     - AES-256-GCM secrets with key IDs for rotation.
     - Hash-only API tokens; Argon2id.
     - An SSRF guard covering IPv6 transition ranges.
     - Log and audit redaction; RBAC with 4 roles.
     - A cryptographically separate live/test boundary.
  7. **One-command deployment.** Zod-validated config, atomic symlink releases, a database backup before every migration, and a health-gated automatic rollback.
- **metrics** (tiles):

  | Value | Label |
  |---|---|
  | ~100 | REST endpoints |
  | 28 | data models |
  | 6 | supplier auth methods |
  | 185 | backend tests |
  | 37 | live E2E tests |
  | 150+ | smoke checks |
  | 5 | AI-import validation layers |
  | 0 | per-supplier code |

- **architecture layers:**

  | Layer | Nodes |
  |---|---|
  | Clients | Partner apps (public API, `vp_` tokens) · Demo checkout (React 19) |
  | Admin | Vue 3.5 + Vuetify back-office · EN/AR, RTL · operator academy |
  | API | Public `/api/v1` · Admin API (JWT + RBAC) · Auth |
  | Core | Routing · Idempotent purchase engine · Supplier protocol engine · Catalog AI importer |
  | Data | MariaDB (Prisma 7) · encrypted vault fields · content-hashed assets |
  | Suppliers | N external suppliers · mock supplier |

- **stack:** TypeScript, Bun, Express 5, Zod 4, Prisma 7, MariaDB, Vue 3.5, Vuetify 3, vue-i18n (EN/AR), ECharts, React 19, Vite 7, Playwright, nginx, PM2.
- **role:** "Sole architect and engineer"
- **honesty line** (pending Q2):
  > "Built from milestone design briefs I wrote, implemented with AI coding agents under explicit guardrails and quality gates."
- **resumeBullets:**
  1. Architected and built a multi-supplier voucher and bill-payment routing platform (Bun, Express 5, Prisma 7, MariaDB, Vue 3): about 100 REST endpoints, a 28-model schema, and supplier onboarding by configuration with no per-supplier code
  2. Designed double-purchase-safe purchasing: idempotency keys, server-side best-price routing, fallback only on failures that happened before the supplier acted, and an audited UNKNOWN reconciliation state
  3. Implemented a generic supplier-integration engine with 6 auth methods, including RFC 9421-style ECDSA P-256 HTTP message signatures and single-flight token refresh
  4. Delivered a "bring your own AI" catalog-curation pipeline: schema-generated prompt kits, five validation layers, SSRF-safe asset ingestion, and transactional apply/undo with three-way merge
  5. Hardened security with AES-256-GCM secrets and key rotation, hash-only API tokens, Argon2id, IPv6-aware SSRF guards, log redaction and RBAC; backed by 185 unit, 37 E2E and 150+ smoke tests

### 6.4 Public-safety rules (enforced by review and by the `check` denylist, §11)

The research flagged these as **not publishable**. The plan treats them as hard rules:

1. **No regional provider, supplier or regulator names.**
   - Say "20 regional payment rails", "external suppliers", "the central bank".
   - Regulator-specific filing formats are out.
2. **No infrastructure details:** IPs, hostnames, `*.internal`, ports, certificate common names, database role names, server paths, repo URLs of private repos.
3. **No vulnerability or gap lists** (the trackers' "known gaps", CORS and SSRF-rebinding notes). These are fine in an interview, never on the site.
4. **No credentials or token formats** beyond generic descriptions (the `vp_`/`pg_live_` prefixes are generic enough; nothing more).
5. **No co-contributor names.**
6. **No production claims** (traffic, volume, uptime) for either system. Status is `pre-production` or `pilot`.
7. **Honest authorship framing** for AI-assisted work (Q2). Don't present the 655k lines of Rust or the 45k lines of TS as hand-written; use metrics about *outcomes* (routes, tests, parity), not lines of code.
8. **Employer naming.** The current public site already names "NeomPay". Keep it unless Salem says otherwise (Q1).

**Denylist storage.** The repo is public, so the denylist itself (provider names, hostnames) **must not be committed**:
- Locally it goes in `.denylist.local` (gitignored).
- In CI it goes in the repository secret `CONTENT_DENYLIST` (newline-separated).
- Generic regex patterns (private IPv4 ranges, `\.internal\b`, `\.local\b`, `-----BEGIN`) are safe to commit in `scripts/check.ts`.

### 6.5 Résumé content selection
- **Summary** (résumé variant, 3 lines):
  > Senior full-stack engineer with 7+ years building systems money moves through: double-entry ledgers, multi-rail payment gateways, voucher routing and multi-tenant banking SaaS. TypeScript/Bun and Rust on PostgreSQL; known for correctness-first architecture, idempotent money flows and exhaustive verification.
- **Experience order:**
  1. Neom (6 bullets, pulled from the payment-gateway, voucher-platform, ledger and loyalty projects).
  2. Elhelga, Saraf, Textly, Tawasol (2–3 bullets each).
  3. Aramtech (3).
  4. Stream, Tafawoek (1–2).
- **Projects:** JS-Katana (open source), RFID platform + DSL, Robotics sub-OS, one line each.
- **Skills:** 5 lines, as `Label: a, b, c`. Plain text, keyword-dense, no chips.
- **Education** and **Languages** (Arabic, native; English, professional).

---

## 7. Design system: modern neo-brutalism

### 7.1 Tokens (`src/styles/tokens.css`)

```css
:root{
  /* palette — light ("paper") */
  --paper:#FFFDF5;      /* page */
  --paper-2:#F3F0E4;    /* alt section bg */
  --ink:#0A0A0A;        /* text, borders, shadows */
  --muted:#4A4A4A;      /* secondary text — 8.9:1 on paper */
  --accent:#FFE600;     /* signal yellow — BACKGROUND ONLY, always with ink text (15.6:1) */
  --accent-2:#FF5C35;   /* hot orange — backgrounds/stamps only, ink text (6.4:1); never white text */
  --accent-3:#7AA7FF;   /* blueprint blue — architecture diagram only, ink text (8.3:1) */
  --ok:#00A86B;         /* status dot only, never text */
  --link:#1D4ED8;       /* inline links 6.6:1 */
  --focus:#1D4ED8;

  /* structure */
  --bw:3px; --bw-sm:2px; --radius:0;
  --sh:6px 6px 0 var(--ink); --sh-sm:3px 3px 0 var(--ink); --sh-lg:10px 10px 0 var(--ink);
  --gap:24px; --gutter:clamp(16px,4vw,48px); --maxw:1240px;

  /* type */
  --f-display:"Archivo Black",system-ui,sans-serif;
  --f-body:"Space Grotesk",system-ui,sans-serif;
  --f-mono:"JetBrains Mono",ui-monospace,monospace;
  --t-hero:clamp(56px,12.5vw,196px);  --t-h2:clamp(36px,6vw,80px); --t-h3:clamp(22px,2.4vw,30px);
  --t-body:18px; --t-small:15px; --t-label:13px;
}
/* dark ("terminal") — ink and paper swap; shadows become paper-colored; accents unchanged */
@media (prefers-color-scheme:dark){ :root:not([data-theme="light"]){ --paper:#0E0E0C; --paper-2:#181814; --ink:#F5F3EA; --muted:#BDBAB0; --link:#8DB4FF; --focus:#FFE600; } }
:root[data-theme="dark"]{ /* same values as above */ }
```

**Rules**
- Saturated colours are surfaces only; text on them is always `#0A0A0A`, even in dark mode. Accent surfaces keep ink text because the accent stays bright.
- At most **one accent per viewport block**: yellow is primary, orange is reserved for status stamps and "hot" callouts, blue only in architecture diagrams.
- Every interactive element has a 3px ink border (≥3:1 non-text contrast) and a visible focus ring: `outline: 3px solid var(--focus); outline-offset: 3px`.

### 7.2 Typography
- **Archivo Black** (display): name, section titles, metric values. Uppercase, `letter-spacing: -0.02em`, `line-height: .88`.
- **Space Grotesk** 400/500/700 (body): 18px, `line-height: 1.55`, measure capped at 68ch.
- **JetBrains Mono** 400/700 (labels): eyebrows, ids (`CASE-01`), dates, stack chips, nav. Uppercase 13px, `letter-spacing: .06em`.
- **Font loading:**
  - `@font-face` with `font-display: swap`;
  - preload only Archivo Black and Space Grotesk 400;
  - metric-matched fallbacks (`size-adjust` / `ascent-override`) to keep CLS ≈ 0.

  Total woff2 budget: ≤ 160 KB.

### 7.3 Core components (`components.css`)

| Component | Spec |
|---|---|
| `.box` | `border: var(--bw) solid var(--ink); background: var(--paper); box-shadow: var(--sh)` |
| `.btn` | `.box` + mono uppercase label, 14px 22px padding. **Hover:** `translate(3px,3px)` and shadow `--sh-sm`. **Active:** `translate(6px,6px)` and shadow `0 0 0`. Variants: `.btn--accent` (yellow bg), `.btn--ink` (ink bg, paper text) |
| `.chip` | 2px border, mono 12px, no shadow; `.chip--on` = yellow bg (filter state, `aria-pressed`) |
| `.stamp` | Rotated (−2° to 3°) bordered label, e.g. `OPEN TO WORK`, `PRE-PRODUCTION`; orange or yellow bg |
| `.tile` | Metric tile: big Archivo Black value, mono label underneath, border, no shadow; laid out as a tight grid with shared borders (`margin: -1.5px` collapse) |
| `.rule` | Full-bleed 3px ink line; section separator |
| `.eyebrow` | `01 / SELECTED WORK`, mono, in an ink bar with paper text |
| `.ledger` | Experience table: grid `[period 14ch][role/org 1fr][type 12ch]`, rows separated by 2px rules, zebra `--paper-2`; on mobile collapses to stacked cards |
| `.layers` | Architecture diagram: each layer is a row (`label` column + nodes as `.box` cells), with ↓ connectors between rows drawn with CSS borders; blue (`--accent-3`) node fill |
| `.dossier` | Flagship case file: header strip (id · org · period · status stamp), two-column body on ≥1024px (narrative left, metrics/stack right), `<details>` for architecture and deep-dive highlights |
| `.grid-bg` | Optional subtle 24px blueprint grid on hero via `background-image: linear-gradient(...)` (pure CSS, no canvas) |

**Motion budget:** only the button press translate (120ms) and the `<details>` open state. Everything is disabled under `prefers-reduced-motion: reduce`. Nothing moves on its own.

### 7.4 Page composition (desktop → mobile)

1. **Nav** (sticky, 3px bottom border, paper bg):
   - left: `SALEM/ELMOTAMED` in mono;
   - middle: `WORK · EXPERIENCE · SKILLS · CONTACT`, with the current section underlined via IntersectionObserver;
   - right: theme toggle `[◐]` and **`RÉSUMÉ ↓`** (`.btn--accent`).

   On mobile, the links collapse into a `<details>` menu (no JS required), and the résumé button stays visible.
2. **Hero:**
   - Giant `SALEM` / `ELMOTAMED` filling the width. "ELMOTAMED" sits on a yellow block that is offset and shadowed.
   - A rotated stamp: `● OPEN TO FULL STACK ROLES`.
   - A **spec sheet** box (key/value rows in mono):
     - ROLE: Senior Full Stack Engineer
     - BASE: Tripoli, LY (UTC+2)
     - FOCUS: Payments · Ledgers · Distributed systems
     - STACK: TS/Bun · Rust · PostgreSQL · Vue
   - The site summary.
   - CTAs: `VIEW WORK →`, `DOWNLOAD RÉSUMÉ (PDF · 2 PP · 104 KB)`.
   - The computed stats as 3–4 `.tile`s: `7+ YEARS`, `10 LANGUAGES`, `8 COMPANIES`, `20 RAILS INTEGRATED`.
3. **01 / FLAGSHIP WORK:** two `.dossier`s (Payment Gateway, Voucher Platform):
   - Problem → Approach (highlight blocks in a 2×N grid) → Outcome;
   - an 8-tile metric strip;
   - the architecture `.layers` diagram inside `<details open>` on desktop, closed on mobile;
   - stack chips;
   - the honesty line in mono small print.
4. **02 / MORE WORK:**
   - filter chips (`ALL · FINTECH · PLATFORM · EMBEDDED · OPEN SOURCE · ARCHITECTURE`);
   - a grid of `.box` cards (`PRJ-03` id, title, org, summary, stack chips);
   - featured cards span two columns.

   Without JS, all cards show and the chips are hidden (`.js` class gate).
5. **03 / EXPERIENCE:** the `.ledger` table.
   - Each row: period (mono) · role @ org · summary, with expandable highlights (`<details>`).
   - Concurrent roles get a small `CONCURRENT` chip, so the many "Present" rows read as intentional.
   - Education is the last row, styled as `EDU`.
6. **04 / TOOLBOX:** skill groups as a bordered matrix; each group heading is an ink bar, and items are plain mono chips. A "Languages spoken" line.
7. **05 / CONTACT:**
   - a full-bleed yellow block with the giant heading *LET'S BUILD SOMETHING THAT HAS TO BE RIGHT.*;
   - buttons: email (with a `COPY` button that gives `aria-live` feedback), LinkedIn, phone (if shown), Résumé PDF, "View résumé as web page".
8. **Footer:** `© 2026 Salem Elmotamed · Tripoli, Libya`, then `Built from profile.json · <short sha> · <date> · resume.json`. The JSON link is the machine-readable JSON Resume export.

**Responsive breakpoints:** 0–599 (single column, shadows drop to `--sh-sm`, hero 56–72px), 600–1023 (two-column cards), ≥1024 (dossier two-column, three-column card grid). 16px minimum side gutter and no horizontal scroll at 320px.

### 7.5 Client JS (`src/client/main.ts`, progressive enhancement only)
1. Theme toggle:
   - reads and writes `localStorage` in try/catch;
   - an inline bootstrap in `<head>` sets `data-theme` before paint, so there's no flash;
   - `aria-pressed` reflects the state.
2. Project filter chips: `aria-pressed`; cards toggled with `hidden`; result count announced via an `aria-live="polite"` region.
3. Copy email to clipboard, with fallback to selecting the text.
4. Nav active-section highlight (IntersectionObserver).
5. Adds the `.js` class on `<html>`.

That's all. Target ≤ 3 KB min+gz; the build fails above 5 KB.

---

## 8. Résumé template and PDF

### 8.1 Layout (`src/resume/template.ts` + `src/styles/resume.css`)
- **A4** (`@page { size: A4; margin: 14mm 16mm }`). Letter variant is a future flag. Single column, block layout only (no flex or grid inside paginated content, per the Safari/Firefox pagination bugs; Chrome is fine, but this keeps `/resume/` printable everywhere).
- **Brutalist but ATS-safe:**
  - **Name:** Archivo Black 28pt, uppercase, with a 3pt ink rule underneath.
  - **Contact line:** plain text with real links, separated by ` · `, in DOM reading order: City · email · phone · linkedin.com/in/… · selmotamed-ctrl.github.io.
  - **Section headings:** Archivo 800, 12pt, uppercase, letter-spaced, with a 2pt ink top border. Standard names: **SUMMARY, SKILLS, EXPERIENCE, PROJECTS, EDUCATION, LANGUAGES**.
  - **Job header:** `Role — Org` (bold), then the dates in mono on the same line (right-aligned with `float: right`). Text order stays role → org → dates, which `pdftotext` reads correctly.
  - **Body:** Archivo 400, 9.75–10.5pt, `line-height: 1.35`, black on white, no colour fills (printer-friendly). `font-variant-ligatures: none; font-feature-settings: "liga" 0, "clig" 0`.
  - **No** icons, images, tables, columns, text boxes, header/footer regions, or skill bars.
- **Pagination:**
  - `break-inside: avoid` on each job block and on headings plus their first bullet;
  - `orphans: 3; widows: 3`;
  - page numbers via Playwright `footerTemplate` (`Salem Elmotamed — Résumé · Page X of Y`, 8pt). This is plain text, so ATS extraction stays clean.
- **On screen**, `/resume/` shows the same document centred on a grey "desk" with a `DOWNLOAD PDF` button and a `← PORTFOLIO` link, both hidden in print. Ctrl+P produces a near-identical PDF.

### 8.2 PDF generation (`scripts/pdf.ts`)
```ts
// pseudo-code
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL("dist/resume/index.html").href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);          // fonts are self-hosted → deterministic
await page.emulateMedia({ media: "print" });
await page.pdf({
  path: `dist/${profile.meta.resumeFileName}`,
  format: "A4", printBackground: true, preferCSSPageSize: true,
  tagged: true,                                           // accessible/tagged PDF (default true; set explicitly)
  displayHeaderFooter: true, headerTemplate: "<span></span>",
  footerTemplate: `<div style="font:8pt Archivo,sans-serif;width:100%;text-align:center">Salem Elmotamed — Résumé · Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`,
});
```
- **PDF metadata:** Chrome sets Title from `<title>Salem Elmotamed — Senior Full Stack Engineer — Résumé</title>`. Chrome doesn't set Author, Subject or Keywords. We **don't add pdf-lib** for this, because the research found no evidence that ATS systems use them. Revisit only if a recruiter asks.
- **Deterministic output:** the same data gives the same layout. A `CreationDate` diff is expected and harmless.

### 8.3 Download UX
- **Button label:** `DOWNLOAD RÉSUMÉ`. Sub-label in mono: `PDF · 2 PP · 104 KB · UPDATED 01 DEC 2026` (from `pdfInfo` and the build date).
- **Markup:** `<a class="btn btn--accent" href="/Salem-Elmotamed-Resume.pdf" download type="application/pdf">`. The visible label stays inside the link text for screen readers.
- **Placement:** nav (always visible), hero, contact, the `/resume/` page, and the 404 page.
- **Secondary:** a "View as web page" link to `/resume/`.

---

## 9. Build pipeline (`scripts/build.ts`)

```
1. clean dist/
2. load + validate content/profile.json      → on error: print Zod issues with JSON paths, exit 1
3. derive()                                  → computed stats, résumé selections, buildInfo
4. bundle assets: Bun.build(client/main.ts, minify) ; concat+minify CSS ; content-hash filenames
   copy fonts (latin woff2 only) from @fontsource → dist/fonts ; copy static/
5. render dist/resume/index.html
6. run scripts/pdf.ts                         → dist/Salem-Elmotamed-Resume.pdf
7. pdfinfo → { pages, bytes }  ; fail if pages > 2 (configurable)
8. render dist/index.html (with pdfInfo), dist/404.html
9. export dist/resume.json (JSON Resume) ; dist/sitemap.xml ; dist/robots.txt
10. run scripts/og.ts                         → dist/og.png (1200×630 brutalist card: name, headline, 3 stats)
11. print summary table (files, sizes, budgets)
```

**`package.json` scripts**

```json
{
  "scripts": {
    "dev": "bun scripts/dev.ts",
    "build": "bun scripts/build.ts",
    "check": "bun scripts/check.ts",
    "test": "bun test",
    "validate": "bun scripts/build.ts --validate-only",
    "preview": "bun scripts/dev.ts --no-watch"
  }
}
```

**`scripts/dev.ts`:** watches `content/` and `src/` and rebuilds; skips the PDF on every keystroke (`--no-pdf`, regenerated on demand at `/resume.pdf?rebuild` or with `bun run build`). It serves `dist/` with `Bun.serve` and live-reloads via SSE.

**Head contents** (`page.ts`):
- `<title>` and meta description, both from data;
- canonical URL;
- Open Graph and Twitter card (`og.png`);
- `theme-color` for light and dark;
- an inline SVG favicon (`SE` in ink on a yellow square);
- font preloads;
- inline JSON-LD;
- the inline theme bootstrap (≤ 300 bytes).

---

## 10. SEO and structured data
- **JSON-LD:** a `ProfilePage` whose `mainEntity` is a `Person`, with these fields:
  - `name`, `jobTitle`, `description`;
  - `address` (Tripoli, LY);
  - `email`;
  - `sameAs` (LinkedIn, GitHub);
  - `knowsAbout`, taken from the skills;
  - `alumniOf` (University of Tripoli);
  - `worksFor` (current org).

  Validate with Google's Rich Results test after deploy.
- **Semantic HTML:**
  - one `<h1>` (the name);
  - `<section aria-labelledby>`;
  - projects as `<article>`;
  - experience as `<ol>`;
  - a skip link.
- `sitemap.xml` lists `/` and `/resume/`; `robots.txt` allows all and points to the sitemap.

---

## 11. Quality gates (`scripts/check.ts`, run locally and in CI after build)

| Gate | How | Fails when |
|---|---|---|
| Schema | Zod parse (also run in build) | Any issue |
| Unit tests | `bun test` (schema fixtures, escaping, md-lite, derive, date math) | Any failure |
| PDF text layer | `pdftotext -layout dist/*.pdf -` | Missing any of: name, email, the 6 section headings, each work org, a keyword list (TypeScript, Rust, PostgreSQL, payment, ledger…) |
| Ligatures | Scan the extracted text for U+FB00–FB06 | Any found |
| PDF pages | `pdfinfo` | Pages > 2 or size > 400 KB |
| Accessibility | Playwright + `@axe-core/playwright` on `/` and `/resume/`, in light **and** dark, at 375px and 1280px | Any `serious` or `critical` violation |
| Contrast spot-check | axe `color-contrast` rule | Included above |
| Links | Parse `dist/**/*.html`; check internal anchors and files exist; check external links with HEAD (skip in CI with `--offline`) | Broken internal link |
| Budgets | File sizes | JS > 5 KB gz, CSS > 25 KB gz, HTML > 80 KB, fonts > 160 KB |
| No-JS render | Playwright with `javaScriptEnabled: false` | Any section missing or empty |
| Overflow | Playwright at 320px: `document.documentElement.scrollWidth > innerWidth` | Horizontal scroll |
| Public safety | Scan `dist/**` text and the PDF text against the committed regexes (private IPv4, `.internal`, `.local`, `BEGIN … KEY`, `DATABASE_URL`) **plus** the private denylist (`.denylist.local` / `CONTENT_DENYLIST` secret) | Any hit (prints file + context) |
| Lighthouse (manual, per release) | Chrome DevTools or `npx lighthouse` | < 95 in any category |

---

## 12. CI/CD (`.github/workflows/deploy.yml`)

```yaml
name: build-and-deploy
on:
  push: { branches: [main] }
  pull_request:                 # build + check only, no deploy
  workflow_dispatch:
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: false }

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4            # pin to current major at implementation time
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.4.0 }
      - run: bun install --frozen-lockfile
      - name: Cache Playwright browsers
        uses: actions/cache@v4
        with:
          path: ~/.cache/ms-playwright
          key: pw-${{ runner.os }}-${{ hashFiles('bun.lock') }}
      - run: bunx playwright install --with-deps chromium
      - run: sudo apt-get install -y poppler-utils
      - run: bun test
      - run: bun run build
      - run: bun run check -- --offline
        env: { CONTENT_DENYLIST: ${{ secrets.CONTENT_DENYLIST }} }
      - uses: actions/upload-pages-artifact@v3
        if: github.ref == 'refs/heads/main'
        with: { path: dist }
  deploy:
    if: github.ref == 'refs/heads/main'
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: ${{ steps.d.outputs.page_url }} }
    steps:
      - id: d
        uses: actions/deploy-pages@v4
```

**One-time manual steps:**
1. Repo **Settings → Pages → Source: GitHub Actions**. It currently deploys from the branch root; until this is switched, the new workflow won't publish.
2. Add the secret `CONTENT_DENYLIST`.

---

## 13. Accessibility, i18n readiness and performance (cross-cutting)
- **WCAG 2.2 AA checklist:**
  - contrast pairs from §7.1 only;
  - focus visible everywhere;
  - targets ≥ 24×24px;
  - skip link;
  - `aria-pressed` on toggles;
  - `aria-live` for copy and filter feedback;
  - no auto-motion;
  - `<details>` for disclosure (native semantics);
  - `lang="en"`;
  - link text that makes sense out of context ("Download résumé (PDF, 104 KB)").
- **RTL-ready:**
  - CSS uses logical properties only (`margin-inline`, `padding-block`, `inset-inline-start`), and box shadows flip with a `[dir=rtl]` token (`--sh-x`).
  - Strings live in data.
  - A future `content/profile.ar.json` plus `lang="ar" dir="rtl"` and IBM Plex Sans Arabic / Noto Kufi Arabic adds an Arabic site and résumé; Chromium shapes Arabic in the PDF natively.
- **Performance:**
  - one HTML document with all content pre-rendered;
  - one hashed CSS file and one hashed JS file (`defer`);
  - 3–4 preloaded woff2 files;
  - no images except `og.png` (not loaded by the page).

  Target: LCP < 1.5s on 4G, CLS < 0.02, TBT ≈ 0.

---

## 14. Open questions for Salem (defaults apply if unanswered)

| # | Question | Default if no answer |
|---|---|---|
| Q1 | Keep naming **NeomPay / Neom** publicly with this level of technical detail? (The current site already does.) | Keep the name; omit internal product and system names |
| Q2 | Include an **honest AI-assisted authorship line** on the flagship projects? It's increasingly valued, and it avoids "655k lines" scepticism. | Yes, the wording in §6.2 and §6.3, in small print |
| Q3 | Status labels: payment gateway `pre-production`, voucher platform `pilot` or `pre-production`? | Both `pre-production` |
| Q4 | **Neom start month** (currently just "2026")? Also confirm that the overlapping "Present" roles (Neom, Elhelga, Saraf, Textly) are all still active. | Ask before shipping; the build warns on a missing month |
| Q5 | Show the **phone number** on the public site, or only in the PDF? | PDF only (`showPhone: {site:false, resume:true}`) to reduce scraping spam |
| Q6 | Résumé paper size: **A4** (MENA/EU) or US Letter? | A4 |
| Q7 | Add a **GitHub** profile link? (`selmotamed-ctrl`) | Yes, if it has public repos worth showing (JS-Katana?) |
| Q8 | Custom domain (e.g. `salem.dev`) now or later? | Later; `meta.siteUrl` makes it a one-line change |

---

## 15. Implementation phases

Each phase ends with a commit and a green `bun run build && bun run check`.

### Phase 0: Decisions (30 min)
- [ ] Salem answers Q1–Q8 (or accepts the defaults).
- [ ] Verify the two ⚠ numbers in §6.2 (ledger throughput).

### Phase 1: Scaffold (1–2 h)
- [ ] `bun init`; add `package.json` scripts, `tsconfig.json` (strict, `moduleResolution: bundler`), and `.gitignore` (`dist/`, `node_modules/`, `.denylist.local`).
- [ ] Install the dependencies from §4.3 with exact versions; run `bunx playwright install chromium` if the cached build doesn't match.
- [ ] Create the folder layout from §4.2. Delete the legacy `index.html` (kept in git history).
- [ ] `src/lib/html.ts`: an `html` tagged template that escapes interpolations (`& < > " '`), arrays joined, `raw()` for trusted fragments, `null`/`false` rendered as empty. Plus `md.ts`, `dates.ts`, and unit tests.

**Accept:** `bun test` passes; escaping tests cover `<script>` and attribute injection.

### Phase 2: Content model and data (3–4 h)
- [ ] `src/schema.ts`: the full Zod schema from §5.2, including the `superRefine` cross-reference checks and lint warnings.
- [ ] `content/profile.json`: migrate **all** existing content (§6.1) and add both flagship projects (§6.2, §6.3) with metrics, layers and résumé bullets. Apply the Q-answers.
- [ ] `src/derive.ts` and `src/load.ts`, with readable errors such as `work[2].projectIds[0]: unknown project "vouchr-platform"`.
- [ ] Fixture tests: duplicate ids, a bad date, a missing caseStudy on a flagship, and a non-https URL must all fail.

**Accept:** `bun run validate` passes on the real profile; every bad fixture fails with a precise path.

### Phase 3: Design system (3–4 h)
- [ ] `tokens.css`, `base.css`, `components.css` per §7.1–7.3; light and dark; reduced motion.
- [ ] Self-hosted fonts with `@font-face`, preload and metric fallbacks.
- [ ] A temporary `/_kitchen-sink.html` (dev only) rendering every component in both themes, for visual review.

**Accept:** a visual check of the kitchen sink in light and dark; axe finds 0 serious issues on it.

### Phase 4: Site renderer (4–6 h)
- [ ] `page.ts` (head, meta, OG, JSON-LD, theme bootstrap), plus the sections in §7.4: nav, hero, flagship dossier, architecture layers, work grid, experience ledger, skills, contact, footer.
- [ ] Zero literal content strings in templates. Labels such as section titles come from a small `ui` block in `profile.json`, which is also the seam for an Arabic version later.
- [ ] `client/main.ts` (§7.5); bundled and hashed.
- [ ] `scripts/dev.ts` with live reload.

**Accept:**
- G2 demo: removing a project from JSON removes it everywhere.
- The no-JS render is complete.
- No horizontal scroll at 320px.

### Phase 5: Résumé and PDF (3–4 h)
- [ ] `resume/template.ts` + `resume.css` (§8.1).
- [ ] `scripts/pdf.ts` (§8.2); the two-pass build wired up (§9); the download button with its meta (§8.3).
- [ ] Tune the content to **exactly 2 pages** (adjust bullet caps in `derive`, not the font size below 9.75pt).
- [ ] `dist/resume.json` export (JSON Resume), validated against the official schema in a test (fetch it once and vendor it into `tests/fixtures/`).

**Accept:** the `pdftotext` and ligature gates pass; the PDF opens correctly in Chrome, Firefox and Evince; text selects and copies in reading order.

### Phase 6: SEO, OG and polish (1–2 h)
- [ ] `scripts/og.ts` (1200×630 brutalist card), `sitemap.xml`, `robots.txt`, `404.html` (brutalist "404 — NOT IN THE LEDGER" with a résumé button).
- [ ] Favicon SVG.

**Accept:** the Rich Results test is valid for ProfilePage; the LinkedIn and Slack link preview shows the OG card (check after deploy).

### Phase 7: QA gates and CI (2–3 h)
- [ ] `scripts/check.ts` with every gate in §11.
- [ ] `.github/workflows/deploy.yml` (§12).
- [ ] Create `.denylist.local` locally with provider names, internal hostnames and the private-repo URL. Add the `CONTENT_DENYLIST` secret.
- [ ] **Switch Pages to the GitHub Actions source**, push, and verify the live site and the PDF download.

**Accept:** CI is green on a PR (build + check only) and on main (deploy); the live URL serves `/`, `/resume/`, the PDF and `resume.json`.

### Phase 8: Content review (1 h, with Salem)
- [ ] Read the PDF top to bottom; check the tone, numbers and dates.
- [ ] Run the extracted text through one free ATS checker (e.g. Jobscan, Resume Worded) as a sanity check.
- [ ] Write the `README.md`: "Edit `content/profile.json` → `bun run dev` → push."

**Estimated total: about 18–26 hours of focused work.**

---

## 16. Risks and mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Playwright incompatibility under Bun | Medium | Run `pdf.ts`/`og.ts` with Node 26 (native TS stripping); they're isolated subprocesses |
| Résumé spills to 3 pages | High during content work | A hard gate in `check`; per-role bullet caps in `derive`; prefer cutting older roles first |
| Leaking confidential details in case studies | Medium | §6.4 rules, the private denylist gate, and the Phase 8 human review |
| Inflated-sounding metrics hurting credibility | Medium | Outcome metrics only (no LOC); honesty line; "pre-production" status; a ⚠ check on throughput numbers |
| Brutalist design hurting readability | Low–Medium | Body text in Space Grotesk at 18px/1.55, 68ch measure, one accent per block, axe contrast gate |
| Font loading race in PDF (fallback font printed) | Low | Self-hosted fonts and `await document.fonts.ready` before `page.pdf()`; the check gate greps `pdffonts` output for `Archivo` |
| Pages source not switched, so the deploy silently does nothing | Medium | An explicit Phase 7 step, and the README notes it |
| Stale PDF vs site | None by design | Both come from the same build of the same data (D3/D6) |

---

## 17. Definition of done

- [ ] `content/profile.json` is the only place content lives; the schema rejects invalid data with precise errors.
- [ ] The live site at `https://selmotamed-ctrl.github.io/` uses the neo-brutalist design, in light and dark, responsive from 320px to 1920px.
- [ ] Both flagship case studies (Payment Gateway, Voucher Platform) are live with metrics, architecture layers, and honest status and authorship lines.
- [ ] **DOWNLOAD RÉSUMÉ** in the nav, hero and contact sections downloads `Salem-Elmotamed-Resume.pdf`:
  - 2 pages, A4;
  - a real text layer with no ligature code points;
  - built from the same data in the same deploy.
- [ ] `/resume/` (HTML), `/resume.json` (JSON Resume), JSON-LD, OG image, sitemap and 404 are all present.
- [ ] CI runs tests, build and every gate in §11 on each push; main auto-deploys.
- [ ] axe: 0 serious or critical issues; Lighthouse ≥ 95 in all categories; JS ≤ 5 KB gz.
- [ ] The README explains editing → preview → deploy in under a minute of reading.
