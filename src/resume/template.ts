import type { Derived } from "../derive.ts";
import { html, join, raw, render } from "../lib/html.ts";
import { md, plain } from "../lib/md.ts";
import { range } from "../lib/dates.ts";
import { formatBytes } from "../site/shared.ts";

export interface ResumeAssets {
  css: string;
}

const short = (url: string) => url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * ATS-first résumé: single column, standard headings, real text, no tables/columns/images.
 * The same HTML is shown at /resume/ and printed to PDF by scripts/pdf.ts.
 */
export function resumePage(d: Derived, a: ResumeAssets): string {
  const { basics, meta, ui, skills, education, languages } = d.profile;
  const H = ui.resume.headings;
  const site = short(meta.siteUrl);
  const phone = basics.phone && basics.showPhone.resume ? basics.phone : null;

  const contactParts = [
    html`${basics.location.city}, ${basics.location.country}`,
    html`<a href="mailto:${basics.email}">${basics.email}</a>`,
    phone && html`<a href="tel:${phone.replace(/[^+\d]/g, "")}">${phone}</a>`,
    ...basics.profiles.filter((p) => p.show.resume).map((p) => html`<a href="${p.url}">${short(p.url)}</a>`),
    html`<a href="${meta.siteUrl}/">${site}</a>`,
  ].filter(Boolean) as ReturnType<typeof html>[];

  const title = `${basics.name} — ${basics.headline} — ${ui.resume.title}`;
  const pdfLabel = d.pdf ? `${ui.resume.download} (${formatBytes(d.pdf.bytes)})` : ui.resume.download;

  return (
    "<!doctype html>\n" +
    render(html`<html lang="${meta.lang}">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>${title}</title>
        <meta name="description" content="${plain(basics.summary.resume)}" />
        <meta name="author" content="${basics.name}" />
        <link rel="canonical" href="${meta.siteUrl}/resume/" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="stylesheet" href="${a.css}" />
      </head>
      <body>
        <nav class="toolbar" aria-label="Résumé actions">
          <a class="tb-btn" href="/">${ui.resume.back}</a>
          <a class="tb-btn tb-btn--hi" href="/${meta.resumeFileName}" download type="application/pdf">${pdfLabel}</a>
        </nav>

        <main class="sheet">
          <header class="r-head">
            <h1>${basics.name}</h1>
            <p class="r-title">${basics.headline}</p>
            <p class="r-contact">${join(contactParts, raw(" <span class=\"sep\">|</span> ").value)}</p>
          </header>

          <section class="r-sec">
            <h2>${H.summary}</h2>
            <p>${md(basics.summary.resume)}</p>
          </section>

          <section class="r-sec">
            <h2>${H.skills}</h2>
            ${skills
              .filter((s) => s.resume)
              .map((s) => html`<p class="r-skill"><strong>${s.label}:</strong> ${s.items.join(", ")}</p>`)}
          </section>

          <section class="r-sec">
            <h2>${H.experience}</h2>
            ${d.resumeWork.map(
              (w) => html`<article class="r-job">
                <h3 class="r-line">
                  <span><span class="r-role">${w.role}</span>, <span class="r-org">${w.org}</span></span>
                  <span class="r-dates">${range(w.start, w.end)}</span>
                </h3>
                ${w.resumeBulletsResolved.length > 0 &&
                html`<ul>${w.resumeBulletsResolved.map((b) => html`<li>${md(b)}</li>`)}</ul>`}
              </article>`,
            )}
          </section>

          ${d.resumeProjects.length > 0 &&
          html`<section class="r-sec">
            <h2>${H.projects}</h2>
            ${d.resumeProjects.map((p) => {
              const link = p.links?.find((l) => l.kind === "repo") ?? p.links?.[0];
              return html`<p class="r-proj">
                <strong>${p.title}</strong>${link && html` (<a href="${link.url}">${short(link.url)}</a>)`}: ${md(p.resumeLine!)}
              </p>`;
            })}
          </section>`}

          <section class="r-sec r-sec--pair">
            <div>
              <h2>${H.education}</h2>
              ${education
                .filter((e) => e.show.resume)
                .map(
                  (e) => html`<p class="r-line"><span><strong>${e.studyType} ${e.area}</strong>, ${e.institution}</span> <span class="r-dates">${range(e.start, e.end)}</span></p>`,
                )}
            </div>
            <div>
              <h2>${H.languages}</h2>
              <p>${languages.map((l) => `${l.language} (${l.fluency.toLowerCase()})`).join(", ")}</p>
            </div>
          </section>
        </main>
      </body>
    </html>`)
  );
}
