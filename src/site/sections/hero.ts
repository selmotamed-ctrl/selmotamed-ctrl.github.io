import type { Derived } from "../../derive.ts";
import { html } from "../../lib/html.ts";
import { md } from "../../lib/md.ts";
import { downloadButton, updated } from "../shared.ts";

export function hero(d: Derived) {
  const { basics, ui } = d.profile;
  return html`<section class="hero" id="top" aria-labelledby="hero-name">
    <div class="wrap">
      <div class="hero__head">
        <h1 class="hero__name" id="hero-name">
          <span class="hero__given">${basics.givenName}</span>
          <span class="hero__family">${basics.familyName}</span>
        </h1>
        ${basics.availability?.open &&
        html`<p class="stamp stamp--hero"><span class="stamp__dot" aria-hidden="true"></span>${basics.availability.text}</p>`}
      </div>

      <div class="hero__grid">
        <div class="hero__copy">
          <p class="hero__headline">${basics.headline}</p>
          <p class="lead">${md(basics.summary.site)}</p>
          <div class="btn-row">
            ${downloadButton(d, ui.hero.ctaResume, "hi")}
            <a class="btn" href="#work">${ui.hero.ctaWork}</a>
          </div>
          <p class="hero__updated data">${updated(d)}</p>
        </div>

        <dl class="spec">
          ${ui.hero.spec.map((r) => html`<div class="spec__row"><dt>${r.k}</dt><dd>${r.v}</dd></div>`)}
        </dl>
      </div>

      <ul class="tally" role="list">
        ${d.heroStats.map((s) => html`<li class="tally__cell"><span class="tally__value">${s.value}</span><span class="tally__label">${s.label}</span></li>`)}
      </ul>
    </div>
  </section>`;
}
