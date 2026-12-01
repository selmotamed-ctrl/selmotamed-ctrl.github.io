import type { Derived } from "../../derive.ts";
import { html } from "../../lib/html.ts";
import { md } from "../../lib/md.ts";
import { statusStamp } from "../shared.ts";

export function workGrid(d: Derived) {
  const { ui } = d.profile;
  const s = ui.sections.work;
  return html`<section class="section" id="more" aria-labelledby="more-h">
    <div class="wrap">
      <header class="section__head">
        <h2 id="more-h">${s.title}</h2>
        <p class="section__sub">${md(s.sub)}</p>
      </header>

      <div class="filters" role="group" aria-label="Filter projects" data-filters hidden>
        ${ui.filters.map(
          (f) => html`<button type="button" class="chip" data-filter="${f.tag}" aria-pressed="${f.tag === "all" ? "true" : "false"}">${f.label}</button>`,
        )}
      </div>
      <p class="visually-hidden" aria-live="polite" data-filter-status></p>

      <ul class="index" role="list">
        ${d.others.map(
          (p) => html`<li class="entry${p.tier === "featured" ? " entry--featured" : ""}" data-tags="${p.tags.join(" ")}">
            <article aria-labelledby="p-${p.id}">
              <p class="entry__meta">
                <span class="data">${p.code}</span>
                ${p.org && html`<span>${p.org}</span>`}
              </p>
              <h3 id="p-${p.id}">${p.title}</h3>
              <p class="entry__summary">${md(p.summary)}</p>
              <div class="entry__foot">
                <ul class="tags" role="list" aria-label="Stack">${p.stack.map((t) => html`<li>${t}</li>`)}</ul>
                ${statusStamp(d, p, "sm")}
              </div>
              ${!!p.links?.length &&
              html`<p class="entry__links">${p.links.map((l) => html`<a href="${l.url}" rel="noopener" target="_blank">${l.label}</a>`)}</p>`}
            </article>
          </li>`,
        )}
      </ul>
    </div>
  </section>`;
}
