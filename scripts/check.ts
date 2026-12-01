/**
 * Quality gates over dist/ (run after `bun run build`).
 *
 *   bun run check              all gates (external links skipped)
 *   bun run check --online     also HEAD-check external links (warnings only)
 *
 * Exit code 1 if any gate fails.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { spawnSync } from "node:child_process";
import { gzipSync } from "node:zlib";
import { chromium, type Browser } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { loadProfile } from "../src/load.ts";
import { plain } from "../src/lib/md.ts";
import { serveDir } from "./lib/serve.ts";

const ROOT = join(import.meta.dir, "..");
const DIST = join(ROOT, "dist");
const args = new Set(process.argv.slice(2));

type Result = { gate: string; ok: boolean; detail: string; warn?: boolean };
const results: Result[] = [];
const pass = (gate: string, detail = "") => results.push({ gate, ok: true, detail });
const fail = (gate: string, detail: string) => results.push({ gate, ok: false, detail });
const warn = (gate: string, detail: string) => results.push({ gate, ok: true, warn: true, detail });

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

if (!existsSync(join(DIST, "index.html"))) {
  console.error("dist/ is missing — run `bun run build` first.");
  process.exit(1);
}

/* 1 ── schema ───────────────────────────────────────────── */
const { profile } = loadProfile();
pass("schema", "content/profile.json valid");
const pdfPath = join(DIST, profile.meta.resumeFileName);
const files = walk(DIST);
const rel = (p: string) => relative(DIST, p);

/* 2 ── PDF: text layer, ligatures, pages, size, fonts ─────── */
function run(cmd: string, a: string[]) {
  const r = spawnSync(cmd, a, { encoding: "utf8" });
  if (r.error) throw new Error(`${cmd} not found (install poppler-utils)`);
  return r.stdout;
}
let pdfText = "";
if (!existsSync(pdfPath)) fail("pdf exists", `${profile.meta.resumeFileName} missing`);
else {
  pdfText = run("pdftotext", ["-layout", pdfPath, "-"]);
  const lower = pdfText.toLowerCase();
  const required = [
    profile.basics.name,
    profile.basics.email,
    ...Object.values(profile.ui.resume.headings),
    ...profile.work.filter((w) => w.show.resume).map((w) => w.org),
    "TypeScript", "Rust", "PostgreSQL", "payment", "ledger", "Vue", "idempot",
  ];
  const missing = required.filter((s) => !lower.includes(s.toLowerCase()));
  missing.length ? fail("pdf text layer", `missing: ${missing.join(", ")}`) : pass("pdf text layer", `${required.length} required strings extracted`);

  const lig = pdfText.match(/[ﬀ-ﬆ]/g);
  lig ? fail("pdf ligatures", `${lig.length} ligature code points (${[...new Set(lig)].join(" ")})`) : pass("pdf ligatures", "none");

  const pages = Number(/^Pages:\s+(\d+)/m.exec(run("pdfinfo", [pdfPath]))?.[1] ?? 0);
  const size = statSync(pdfPath).size;
  pages > profile.meta.maxResumePages || pages < 1
    ? fail("pdf pages", `${pages} (max ${profile.meta.maxResumePages})`)
    : pass("pdf pages", `${pages}`);
  size > 400 * 1024 ? fail("pdf size", `${Math.round(size / 1024)} KB > 400 KB`) : pass("pdf size", `${Math.round(size / 1024)} KB`);

  const fonts = run("pdffonts", [pdfPath]);
  /Archivo/.test(fonts) ? pass("pdf fonts", "Archivo embedded") : fail("pdf fonts", "Archivo not embedded (fallback font printed?)");
}

/* 3 ── budgets ──────────────────────────────────────────── */
const gz = (p: string) => gzipSync(readFileSync(p)).byteLength;
const budget = (gate: string, paths: string[], limit: number, gzip: boolean) => {
  const bytes = paths.reduce((a, p) => a + (gzip ? gz(p) : statSync(p).size), 0);
  const label = `${(bytes / 1024).toFixed(1)} KB${gzip ? " gz" : ""} / ${limit} KB`;
  bytes > limit * 1024 ? fail(gate, label) : pass(gate, label);
};
budget("budget js", files.filter((f) => f.endsWith(".js")), 5, true);
budget("budget css", files.filter((f) => /assets\/site\..*\.css$/.test(f)), 25, true);
budget("budget html", [join(DIST, "index.html")], 80, false);
budget("budget fonts", files.filter((f) => f.endsWith(".woff2")), 160, false);

/* 4 ── public safety: generic patterns + private denylist ──── */
const PATTERNS: Array<[string, RegExp]> = [
  ["private IPv4", /\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/],
  [".internal host", /\b[\w-]+\.internal\b/i],
  [".local host", /\b[\w-]+\.local\b/i],
  ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["DATABASE_URL", /DATABASE_URL|postgres(ql)?:\/\/\w+:\w+@/i],
  ["live API key", /\b(pg_live|vp)_[A-Za-z0-9]{12,}\b/],
];
const denyRaw =
  process.env.CONTENT_DENYLIST ?? (existsSync(join(ROOT, ".denylist.local")) ? readFileSync(join(ROOT, ".denylist.local"), "utf8") : "");
const deny = denyRaw
  .split("\n")
  .map((s) => s.trim())
  .filter((s) => s && !s.startsWith("#"));
const textFiles = files.filter((f) => /\.(html|json|xml|txt|css|js|svg)$/.test(f));
const corpus: Array<[string, string]> = [...textFiles.map((f) => [rel(f), readFileSync(f, "utf8")] as [string, string]), ["résumé PDF text", pdfText]];
const hits: string[] = [];
for (const [name, text] of corpus) {
  for (const [label, re] of PATTERNS) {
    const m = re.exec(text);
    if (m) hits.push(`${name}: ${label} "${m[0]}"`);
  }
  const lower = text.toLowerCase();
  for (const term of deny) if (lower.includes(term.toLowerCase())) hits.push(`${name}: denylisted term (${term.length} chars)`);
}
hits.length
  ? fail("public safety", hits.join("; "))
  : pass("public safety", `${PATTERNS.length} patterns, ${deny.length} denylist terms${deny.length ? "" : " (no .denylist.local / CONTENT_DENYLIST)"}`);
if (!deny.length) warn("denylist", "empty: create .denylist.local (gitignored) with provider/host names to block");

/* 5 ── internal links + JSON-LD ─────────────────────────── */
const htmlFiles = files.filter((f) => f.endsWith(".html"));
const broken: string[] = [];
const external = new Set<string>();
for (const f of htmlFiles) {
  const src = readFileSync(f, "utf8");
  const ids = new Set([...src.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const [, href] of src.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (href!.startsWith("#")) {
      if (href !== "#" && !ids.has(href!.slice(1))) broken.push(`${rel(f)} → ${href}`);
    } else if (href!.startsWith("/")) {
      const target = join(DIST, href!.split(/[?#]/)[0]!);
      const ok = existsSync(target) && (!statSync(target).isDirectory() || existsSync(join(target, "index.html")));
      if (!ok) broken.push(`${rel(f)} → ${href}`);
    } else if (href!.startsWith("http")) external.add(href!);
  }
  for (const [, json] of src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      const ld = JSON.parse(json!);
      if (ld["@type"] !== "ProfilePage" || !ld.mainEntity?.name) broken.push(`${rel(f)}: JSON-LD missing ProfilePage/Person`);
    } catch {
      broken.push(`${rel(f)}: JSON-LD does not parse`);
    }
  }
}
broken.length ? fail("internal links", broken.join("; ")) : pass("internal links", `${htmlFiles.length} pages, ${external.size} external links`);

if (args.has("--online")) {
  const bad: string[] = [];
  await Promise.all(
    [...external].map(async (u) => {
      try {
        const r = await fetch(u, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(8000) });
        if (r.status >= 400 && ![403, 429, 999].includes(r.status)) bad.push(`${u} (${r.status})`);
      } catch (e) {
        bad.push(`${u} (${(e as Error).name})`);
      }
    }),
  );
  bad.length ? warn("external links", bad.join("; ")) : pass("external links", `${external.size} reachable`);
}

/* 6 ── browser gates: axe, no-JS render, overflow ───────── */
const server = serveDir(DIST);
const origin = `http://127.0.0.1:${server.port}`;
let browser: Browser | undefined;
try {
  browser = await chromium.launch();
  const axeIssues: string[] = [];
  for (const path of ["/", "/resume/", "/404.html"]) {
    for (const scheme of ["light", "dark"] as const) {
      for (const width of [375, 1280]) {
        if (path !== "/" && (scheme === "dark" || width === 375)) continue; // résumé/404: one pass is enough
        const ctx = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: scheme, reducedMotion: "reduce" });
        const page = await ctx.newPage();
        await page.goto(origin + path, { waitUntil: "networkidle" });
        const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        for (const v of r.violations.filter((v) => v.impact === "serious" || v.impact === "critical")) {
          axeIssues.push(`${path} ${scheme} ${width}px: ${v.id} (${v.nodes.length}× e.g. ${v.nodes[0]?.target.join(" ")})`);
        }
        await ctx.close();
      }
    }
  }
  axeIssues.length ? fail("accessibility (axe)", axeIssues.join("; ")) : pass("accessibility (axe)", "0 serious/critical · light+dark · 375+1280px");

  // no-JS render: every section present with content; all projects listed
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(origin + "/", { waitUntil: "load" });
  const sections = await page.evaluate(() =>
    ["top", "work", "more", "experience", "skills", "contact"].map((id) => [id, (document.getElementById(id)?.innerText ?? "").length] as const),
  );
  const empty = sections.filter(([, len]) => len < 50).map(([id]) => id);
  const entries = await page.locator(".index .entry:visible").count();
  const expected = profile.projects.filter((p) => p.show.site && p.tier !== "flagship").length;
  const titles = (await page.evaluate(() => document.body.innerText)).toLowerCase();
  const missingTitles = profile.projects.filter((p) => p.show.site && !titles.includes(plain(p.title).toLowerCase()));
  if (empty.length || entries !== expected || missingTitles.length)
    fail("no-JS render", `empty: [${empty}] entries ${entries}/${expected} missing: [${missingTitles.map((p) => p.id)}]`);
  else pass("no-JS render", `6 sections, ${entries} projects, all titles present`);
  await ctx.close();

  // horizontal overflow at 320px
  const overflow: string[] = [];
  for (const path of ["/", "/resume/"]) {
    const c = await browser.newContext({ viewport: { width: 320, height: 800 } });
    const p = await c.newPage();
    await p.goto(origin + path, { waitUntil: "networkidle" });
    const [sw, iw] = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    if (sw! > iw!) overflow.push(`${path}: ${sw}px > ${iw}px`);
    await c.close();
  }
  overflow.length ? fail("overflow @320px", overflow.join("; ")) : pass("overflow @320px", "no horizontal scroll");
} finally {
  await browser?.close();
  server.stop(true);
}

/* report ───────────────────────────────────────────────── */
const w = Math.max(...results.map((r) => r.gate.length));
for (const r of results) console.log(`  ${r.ok ? (r.warn ? "⚠" : "✓") : "✗"} ${r.gate.padEnd(w)}  ${r.detail}`);
const failed = results.filter((r) => !r.ok);
console.log(failed.length ? `\n  ${failed.length} gate(s) failed` : `\n  all ${results.length} gates passed`);
process.exit(failed.length ? 1 : 0);
