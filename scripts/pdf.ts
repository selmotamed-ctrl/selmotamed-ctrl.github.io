import { chromium, type Browser } from "playwright";
import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

export interface PdfResult {
  pages: number;
  bytes: number;
}

/** Print a served page to PDF with Chromium (real, tagged text layer). */
export async function renderPdf(
  browser: Browser,
  url: string,
  outPath: string,
  footerText: string,
): Promise<PdfResult> {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ media: "print" });
  await page.pdf({
    path: outPath,
    format: "A4",
    printBackground: true,
    preferCSSPageSize: true,
    tagged: true,
    outline: false,
    displayHeaderFooter: true,
    headerTemplate: "<span></span>",
    footerTemplate: `<div style="font:7.5px Arial,Helvetica,sans-serif;color:#555;width:100%;padding:0 15mm;display:flex;justify-content:space-between"><span>${escapeHtml(footerText)}</span><span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span></div>`,
  });
  await page.close();
  return pdfInfo(outPath);
}

export function pdfInfo(path: string): PdfResult {
  const bytes = statSync(path).size;
  const r = spawnSync("pdfinfo", [path], { encoding: "utf8" });
  const m = r.status === 0 ? /^Pages:\s+(\d+)/m.exec(r.stdout) : null;
  if (m) return { pages: Number(m[1]), bytes };
  // fallback without poppler: count page objects
  const raw = readFileSync(path, "latin1");
  const pages = (raw.match(/\/Type\s*\/Page(?!s)/g) ?? []).length;
  return { pages, bytes };
}

export async function launch(): Promise<Browser> {
  return chromium.launch();
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}
