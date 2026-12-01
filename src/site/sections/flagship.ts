import type { Derived } from "../../derive.ts";
import type { Project } from "../../schema.ts";
import { html } from "../../lib/html.ts";
import { md } from "../../lib/md.ts";
import { range } from "../../lib/dates.ts";
import { stackList, statusStamp } from "../shared.ts";
import { architecture } from "./architecture.ts";

function dossier(d: Derived, p: Project, index: number) {
  const cs = p.caseStudy!;
  const L = d.profile.ui.caseStudy;
  const hid = `case-${p.id}`;
  return html`<article class="dossier" id="${hid}" aria-labelledby="${hid}-h">
    <header class="dossier__bar">
      <span class="data">${p.code}</span>
      ${p.org && html`<span>${p.org}</span>`}
      ${p.period && html`<span class="data">${range(p.period.start, p.period.end)}</span>`}
      <span class="dossier__role">${L.role}: ${cs.role}</span>
    </header>

    <div class="dossier__body">
      <div class="dossier__title">
        <h3 id="${hid}-h">${p.title}</h3>
        ${statusStamp(d, p, "lg")}
      </div>
      <p class="lead dossier__summary">${md(p.summary)}</p>

      <div class="dossier__cols">
        <div class="dossier__problem">
          <h4>${L.problem}</h4>
          <p>${md(cs.problem)}</p>
        </div>
        <div class="dossier__metrics">
          <h4 class="visually-hidden">${L.metrics}</h4>
          <dl class="metrics">
            ${cs.metrics.map(
              (m) => html`<div class="metric"${m.note ? html` title="${m.note}"` : ""}>
                <dt>${m.label}</dt>
                <dd>${m.value}</dd>
              </div>`,
            )}
          </dl>
        </div>
      </div>

      <h4 class="dossier__h">${L.approach}</h4>
      <ul class="approach" role="list">
        ${cs.approach.map((a) => html`<li><h5>${a.title}</h5><p>${md(a.text)}</p></li>`)}
      </ul>

      ${cs.architecture && architecture(cs.architecture, L.architecture, index === 0)}

      <div class="dossier__outcome">
        <h4>${L.outcome}</h4>
        <p>${md(cs.outcome)}</p>
      </div>

      <div class="dossier__foot">
        <h4 class="visually-hidden">${L.stack}</h4>
        ${stackList(p.stack, `${p.title}: ${L.stack}`)}
        ${cs.honesty && html`<p class="dossier__note">${md(cs.honesty)}</p>`}
      </div>
    </div>
  </article>`;
}

export function flagship(d: Derived) {
  const s = d.profile.ui.sections.flagship;
  return html`<section class="section" id="work" aria-labelledby="work-h">
    <div class="wrap">
      <header class="section__head">
        <h2 id="work-h">${s.title}</h2>
        <p class="section__sub">${md(s.sub)}</p>
      </header>
      <div class="dossiers">${d.flagships.map((p, i) => dossier(d, p, i))}</div>
    </div>
  </section>`;
}
