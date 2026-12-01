import type { Browser } from "playwright";
import type { Derived } from "../src/derive.ts";
import { html, render } from "../src/lib/html.ts";

/** 1200×630 Open Graph card, rendered from the same data and fonts as the site. */
export async function renderOg(browser: Browser, d: Derived, origin: string, outPath: string) {
  const { basics } = d.profile;
  const doc = render(html`<!doctype html>
    <html>
      <head>
        <link rel="stylesheet" href="${origin}/fonts.css" />
        <style>
          * { margin: 0; box-sizing: border-box; }
          body { width: 1200px; height: 630px; background: #fff; color: #000; font-family: Archivo, sans-serif;
            border: 14px solid #000; padding: 52px 60px; display: flex; flex-direction: column; justify-content: space-between; }
          h1 { font: 400 112px/.84 "Archivo Black"; text-transform: uppercase; letter-spacing: -.035em; }
          .row { display: flex; justify-content: space-between; align-items: flex-end; gap: 40px; }
          .role { font-weight: 800; font-size: 34px; }
          .focus { font-size: 24px; margin-top: 8px; }
          .tally { display: flex; border: 6px solid #000; background: #ffe600; box-shadow: 12px 12px 0 #000; }
          .tally div { padding: 14px 22px; } .tally div + div { border-left: 6px solid #000; }
          .tally b { display: block; font: 400 54px/1 "Archivo Black"; } .tally span { font-weight: 600; font-size: 18px; }
        </style>
      </head>
      <body>
        <h1>${basics.givenName}<br />${basics.familyName}</h1>
        <div class="row">
          <div>
            <p class="role">${basics.headline}</p>
            <p class="focus">${d.profile.ui.hero.spec.find((s) => /focus/i.test(s.k))?.v ?? ""}</p>
          </div>
          <div class="tally">
            ${d.heroStats.slice(0, 3).map((s) => html`<div><b>${s.value}</b><span>${s.label}</span></div>`)}
          </div>
        </div>
      </body>
    </html>`);
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(doc, { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: outPath, type: "png" });
  await page.close();
}
