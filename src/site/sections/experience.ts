import type { Derived } from "../../derive.ts";
import { html } from "../../lib/html.ts";
import { md } from "../../lib/md.ts";
import { range } from "../../lib/dates.ts";

export function experience(d: Derived) {
  const { ui, education, languages } = d.profile;
  const s = ui.sections.experience;
  return html`<section class="section section--alt" id="experience" aria-labelledby="experience-h">
    <div class="wrap">
      <header class="section__head">
        <h2 id="experience-h">${s.title}</h2>
        <p class="section__sub">${md(s.sub)}</p>
      </header>

      <table class="ledger">
        <caption class="visually-hidden">Work history, most recent first</caption>
        <thead>
          <tr>
            <th scope="col">Period</th>
            <th scope="col">Role</th>
            <th scope="col">Organisation</th>
            <th scope="col">Entry</th>
          </tr>
        </thead>
        <tbody>
          ${d.work.map(
            (w) => html`<tr>
              <td class="ledger__period data">
                <span>${range(w.start, w.end)}</span>
                ${w.concurrent && html`<span class="ledger__flag">${ui.concurrent}</span>`}
              </td>
              <th scope="row" class="ledger__role">${w.role}</th>
              <td class="ledger__org">${w.org}</td>
              <td class="ledger__entry">
                <ul role="list">${w.highlights.map((h) => html`<li>${md(h)}</li>`)}</ul>
              </td>
            </tr>`,
          )}
        </tbody>
        <tfoot>
          ${education
            .filter((e) => e.show.site)
            .map(
              (e) => html`<tr>
                <th scope="row">${ui.resume.headings.education}</th>
                <td colspan="3">${e.studyType} ${e.area}, ${e.institution}<span class="data">${range(e.start, e.end)}</span></td>
              </tr>`,
            )}
          <tr>
            <th scope="row">${ui.resume.headings.languages}</th>
            <td colspan="3">${languages.map((l, i) => html`${i ? ", " : ""}${l.language} (${l.fluency.toLowerCase()})`)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  </section>`;
}
