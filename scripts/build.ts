/**
 * content/profile.json ──► validate ──► derive ──► render ──► dist/
 *
 *   bun scripts/build.ts                 full build (site + résumé + PDF + OG)
 *   bun scripts/build.ts --validate-only only validate the content
 *   bun scripts/build.ts --no-pdf        skip Chromium (keeps an existing PDF/OG if present)
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { ContentError, loadProfile } from "../src/load.ts";
import { derive, type BuildInfo, type PdfInfo } from "../src/derive.ts";
import { FAVICON, notFoundPage, sitePage, type Assets } from "../src/site/page.ts";
import { resumePage } from "../src/resume/template.ts";
import { toJsonResume } from "../src/export/jsonresume.ts";
import { formatBytes } from "../src/site/shared.ts";
import { serveDir } from "./lib/serve.ts";
import { launch, pdfInfo, renderPdf } from "./pdf.ts";
import { renderOg } from "./og.ts";

export const ROOT = resolve(import.meta.dir, "..");
export const DIST = join(ROOT, "dist");
const STYLES = join(ROOT, "src/styles");

const FONT_FILES: Array<[pkg: string, file: string]> = [
  ["archivo-black", "archivo-black-latin-400-normal.woff2"],
  ["archivo", "archivo-latin-400-normal.woff2"],
  ["archivo", "archivo-latin-600-normal.woff2"],
  ["archivo", "archivo-latin-800-normal.woff2"],
  ["jetbrains-mono", "jetbrains-mono-latin-400-normal.woff2"],
];
const PRELOAD = ["/fonts/archivo-black-latin-400-normal.woff2", "/fonts/archivo-latin-400-normal.woff2"];
const SITE_CSS = ["fonts.css", "tokens.css", "base.css", "components.css", "sections.css", "print.css"];
const RESUME_CSS = ["fonts.css", "resume.css"];

export interface BuildOptions {
  pdf?: boolean;
  quiet?: boolean;
}

export interface BuildResult {
  files: Array<{ path: string; bytes: number }>;
  pdf?: PdfInfo;
  warnings: string[];
}

const hash = (s: string | Uint8Array) => createHash("sha256").update(s).digest("hex").slice(0, 10);

/** Conservative CSS minifier: comments + whitespace only (no semantic rewrites). */
function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{};,>])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

function write(rel: string, content: string | Uint8Array, files: BuildResult["files"]) {
  const abs = join(DIST, rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content);
  files.push({ path: rel, bytes: typeof content === "string" ? Buffer.byteLength(content) : content.byteLength });
}

function buildInfo(): BuildInfo {
  let sha = process.env.GITHUB_SHA?.slice(0, 7) ?? "";
  if (!sha) {
    const r = spawnSync("git", ["rev-parse", "--short", "HEAD"], { cwd: ROOT, encoding: "utf8" });
    sha = r.status === 0 ? r.stdout.trim() : "local";
  }
  const dirty = spawnSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" }).stdout?.trim();
  return { date: new Date(), sha: dirty && !process.env.CI ? `${sha}+dev` : sha };
}

export async function build(opts: BuildOptions = {}): Promise<BuildResult> {
  const t0 = performance.now();
  const log = (...a: unknown[]) => !opts.quiet && console.log(...a);
  const { profile, warnings } = loadProfile();
  for (const w of warnings) log(`  ⚠ ${w}`);

  const pdfName = profile.meta.resumeFileName;
  const keep: Record<string, Buffer> = {};
  if (opts.pdf === false) {
    for (const f of [pdfName, "og.png"]) if (existsSync(join(DIST, f))) keep[f] = readFileSync(join(DIST, f));
  }

  rmSync(DIST, { recursive: true, force: true });
  mkdirSync(DIST, { recursive: true });
  const files: BuildResult["files"] = [];

  /* assets ─────────────────────────────────────────────── */
  const fontsCss = readFileSync(join(STYLES, "fonts.css"), "utf8");
  const siteCss = minifyCss(SITE_CSS.map((f) => readFileSync(join(STYLES, f), "utf8")).join("\n"));
  const resumeCss = minifyCss(RESUME_CSS.map((f) => readFileSync(join(STYLES, f), "utf8")).join("\n"));
  const js = await Bun.build({ entrypoints: [join(ROOT, "src/client/main.ts")], minify: true, target: "browser" });
  if (!js.success) throw new Error(`client bundle failed:\n${js.logs.join("\n")}`);
  const jsText = await js.outputs[0]!.text();

  const assets: Assets = {
    css: `/assets/site.${hash(siteCss)}.css`,
    js: `/assets/main.${hash(jsText)}.js`,
    preload: PRELOAD,
  };
  const resumeCssPath = `/assets/resume.${hash(resumeCss)}.css`;
  write(assets.css.slice(1), siteCss, files);
  write(assets.js.slice(1), jsText, files);
  write(resumeCssPath.slice(1), resumeCss, files);
  write("fonts.css", minifyCss(fontsCss), files);
  for (const [pkg, file] of FONT_FILES) {
    write(`fonts/${file}`, readFileSync(join(ROOT, "node_modules/@fontsource", pkg, "files", file)), files);
  }
  write("favicon.svg", FAVICON, files);
  write("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${profile.meta.siteUrl}/sitemap.xml\n`, files);
  write(".nojekyll", "", files);

  /* pass 1: résumé HTML → PDF ─────────────────────────────── */
  const info = buildInfo();
  let pdf: PdfInfo | undefined;
  write("resume/index.html", resumePage(derive(profile, info), { css: resumeCssPath }), files);

  if (opts.pdf !== false) {
    const server = serveDir(DIST);
    const browser = await launch();
    try {
      const origin = `http://127.0.0.1:${server.port}`;
      pdf = await renderPdf(browser, `${origin}/resume/`, join(DIST, pdfName), `${profile.basics.name} — ${profile.ui.resume.title}`);
      files.push({ path: pdfName, bytes: pdf.bytes });
      await renderOg(browser, derive(profile, info), origin, join(DIST, "og.png"));
      files.push({ path: "og.png", bytes: readFileSync(join(DIST, "og.png")).byteLength });
    } finally {
      await browser.close();
      server.stop(true);
    }
    if (pdf.pages > profile.meta.maxResumePages) {
      warnings.push(`résumé PDF has ${pdf.pages} pages (max ${profile.meta.maxResumePages})`);
      log(`  ⚠ résumé PDF has ${pdf.pages} pages (meta.maxResumePages = ${profile.meta.maxResumePages})`);
    }
  } else {
    for (const [f, buf] of Object.entries(keep)) {
      writeFileSync(join(DIST, f), buf);
      files.push({ path: f, bytes: buf.byteLength });
    }
    if (keep[pdfName]) pdf = pdfInfo(join(DIST, pdfName));
  }

  /* pass 2: everything that shows PDF metadata ─────────────── */
  const d = derive(profile, info, pdf);
  write("resume/index.html", resumePage(d, { css: resumeCssPath }), files);
  write("index.html", sitePage(d, assets), files);
  write("404.html", notFoundPage(d, assets), files);
  write("resume.json", JSON.stringify(toJsonResume(d), null, 2), files);
  const day = info.date.toISOString().slice(0, 10);
  write(
    "sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      ["/", "/resume/"].map((p) => `  <url><loc>${profile.meta.siteUrl}${p}</loc><lastmod>${day}</lastmod></url>`).join("\n") +
      `\n</urlset>\n`,
    files,
  );

  // de-duplicate (résumé HTML written twice)
  const uniq = new Map(files.map((f) => [f.path, f]));
  const result = { files: [...uniq.values()], pdf, warnings };

  if (!opts.quiet) {
    const pad = Math.max(...result.files.map((f) => f.path.length));
    for (const f of result.files.filter((f) => !f.path.startsWith("fonts/"))) console.log(`  ${f.path.padEnd(pad)}  ${formatBytes(f.bytes).padStart(7)}`);
    const fontBytes = result.files.filter((f) => f.path.startsWith("fonts/")).reduce((a, f) => a + f.bytes, 0);
    console.log(`  ${"fonts/* (" + FONT_FILES.length + " files)"}`.padEnd(pad + 2) + `  ${formatBytes(fontBytes).padStart(7)}`);
    if (pdf) console.log(`\n  résumé: ${pdf.pages} page(s), ${formatBytes(pdf.bytes)}`);
    console.log(`  built in ${Math.round(performance.now() - t0)} ms → dist/`);
  }
  return result;
}

if (import.meta.main) {
  const args = new Set(process.argv.slice(2));
  try {
    if (args.has("--validate-only")) {
      const { warnings } = loadProfile();
      for (const w of warnings) console.log(`  ⚠ ${w}`);
      console.log("  ✓ content/profile.json is valid");
    } else {
      await build({ pdf: !args.has("--no-pdf") });
    }
  } catch (e) {
    if (e instanceof ContentError) {
      console.error(e.message);
      process.exit(1);
    }
    throw e;
  }
}

