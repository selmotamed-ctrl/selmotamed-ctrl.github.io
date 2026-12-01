import type { Derived } from "../../derive.ts";
import { html } from "../../lib/html.ts";
import { md } from "../../lib/md.ts";

export function skills(d: Derived) {
  const s = d.profile.ui.sections.skills;
  return html`<section class="section" id="skills" aria-labelledby="skills-h">
    <div class="wrap">
      <header class="section__head">
        <h2 id="skills-h">${s.title}</h2>
        <p class="section__sub">${md(s.sub)}</p>
      </header>
      <div class="matrix">
        ${d.skills.map(
          (g) => html`<section class="matrix__group" aria-labelledby="sk-${g.id}">
            <h3 id="sk-${g.id}">${g.label}</h3>
            <ul class="tags" role="list">${g.items.map((i) => html`<li>${i}</li>`)}</ul>
          </section>`,
        )}
      </div>
    </div>
  </section>`;
}
