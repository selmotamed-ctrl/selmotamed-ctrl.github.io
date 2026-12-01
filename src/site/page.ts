import type { Derived } from "../derive.ts";
import { html, raw, render, type Safe } from "../lib/html.ts";
import { plain } from "../lib/md.ts";
import { jsonLd, scriptJson } from "./jsonld.ts";
import { nav } from "./sections/nav.ts";
import { hero } from "./sections/hero.ts";
import { flagship } from "./sections/flagship.ts";
import { workGrid } from "./sections/work-grid.ts";
import { experience } from "./sections/experience.ts";
import { skills } from "./sections/skills.ts";
import { contact, footer } from "./sections/contact.ts";
import { downloadButton } from "./shared.ts";

export interface Assets {
  css: string; // "/assets/site.abc123.css"
  js: string; // "/assets/main.abc123.js"
  preload: string[]; // font URLs
}

/** Runs before first paint: apply saved theme, flag JS. Kept tiny and inline. */
const BOOT = `(function(){var r=document.documentElement;r.className=r.className.replace("no-js","js");try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")r.dataset.theme=t}catch(e){}})()`;

export const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#ffe600"/><rect x="3" y="3" width="58" height="58" fill="none" stroke="#000" stroke-width="6"/><text x="32" y="44" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="30" text-anchor="middle" fill="#000">SE</text></svg>`;

function head(d: Derived, a: Assets, opts: { title: string; description: string; path: string; jsonld?: boolean }): Safe {
  const { meta } = d.profile;
  const url = `${meta.siteUrl}${opts.path}`;
  return html`<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${opts.title}</title>
    <meta name="description" content="${opts.description}" />
    <link rel="canonical" href="${url}" />
    <meta name="author" content="${d.profile.basics.name}" />
    <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)" />
    <meta property="og:type" content="profile" />
    <meta property="og:title" content="${opts.title}" />
    <meta property="og:description" content="${opts.description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${meta.siteUrl}/og.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="profile:first_name" content="${d.profile.basics.givenName}" />
    <meta property="profile:last_name" content="${d.profile.basics.familyName}" />
    <meta name="twitter:card" content="summary_large_image" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    ${a.preload.map((f) => html`<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin />`)}
    <link rel="stylesheet" href="${a.css}" />
    <script>${raw(BOOT)}</script>
    ${opts.jsonld && html`<script type="application/ld+json">${raw(scriptJson(jsonLd(d)))}</script>`}
    <script src="${a.js}" defer></script>
  </head>`;
}

export function sitePage(d: Derived, a: Assets): string {
  const { meta, ui } = d.profile;
  return (
    "<!doctype html>\n" +
    render(html`<html lang="${meta.lang}" class="no-js">
      ${head(d, a, { title: meta.title, description: meta.description, path: "/", jsonld: true })}
      <body>
        <a class="skip" href="#main">${ui.skip}</a>
        ${nav(d)}
        <main id="main">
          ${hero(d)} ${flagship(d)} ${workGrid(d)} ${experience(d)} ${skills(d)} ${contact(d)}
        </main>
        ${footer(d)}
      </body>
    </html>`)
  );
}

export function notFoundPage(d: Derived, a: Assets): string {
  const { meta, ui } = d.profile;
  return (
    "<!doctype html>\n" +
    render(html`<html lang="${meta.lang}" class="no-js">
      ${head(d, a, { title: `${ui.notFound.title} · ${d.profile.basics.name}`, description: plain(ui.notFound.text), path: "/404.html" })}
      <body>
        <main id="main" class="notfound">
          <div class="wrap">
            <p class="stamp stamp--lg">404</p>
            <h1>${ui.notFound.title}</h1>
            <p class="lead">${ui.notFound.text}</p>
            <div class="btn-row">
              <a class="btn" href="/">${ui.notFound.home}</a>
              ${downloadButton(d, ui.hero.ctaResume, "hi")}
            </div>
          </div>
        </main>
      </body>
    </html>`)
  );
}
