import type { Derived } from "../../derive.ts";
import { html } from "../../lib/html.ts";
import { md } from "../../lib/md.ts";
import { stamp } from "../../lib/dates.ts";
import { downloadButton } from "../shared.ts";

export function contact(d: Derived) {
  const { basics, ui } = d.profile;
  const s = ui.sections.contact;
  const tel = basics.phone?.replace(/[^+\d]/g, "");
  return html`<section class="contact" id="contact" aria-labelledby="contact-h">
    <div class="wrap">
      <h2 id="contact-h">${s.title}</h2>
      <p class="contact__sub">${md(s.sub)}</p>
      <ul class="contact__list" role="list">
        <li class="contact__row">
          <span class="contact__k">Email</span>
          <a class="contact__v" href="mailto:${basics.email}" id="contact-email">${basics.email}</a>
          <button class="btn btn--sm btn--paper" type="button" data-copy="${basics.email}" data-copied-label="${ui.copy.copied}" hidden>${ui.copy.copy}</button>
        </li>
        ${basics.profiles
          .filter((p) => p.show.site)
          .map(
            (p) => html`<li class="contact__row">
              <span class="contact__k">${p.network}</span>
              <a class="contact__v" href="${p.url}" rel="noopener me" target="_blank">${p.url.replace(/^https:\/\/(www\.)?/, "")}</a>
            </li>`,
          )}
        ${basics.phone &&
        basics.showPhone.site &&
        html`<li class="contact__row"><span class="contact__k">Phone</span><a class="contact__v" href="tel:${tel}">${basics.phone}</a></li>`}
      </ul>
      <div class="btn-row contact__cta">
        ${downloadButton(d, ui.hero.ctaResume, "plain")}
        <a class="btn btn--paper" href="/resume/">${ui.resume.viewWeb}</a>
      </div>
      <p class="contact__status" role="status" aria-live="polite" data-copy-status></p>
    </div>
  </section>`;
}

export function footer(d: Derived) {
  const { basics, ui } = d.profile;
  return html`<footer class="footer">
    <div class="wrap footer__in">
      <p>© ${d.build.date.getUTCFullYear()} ${basics.name}, ${basics.location.city}, ${basics.location.country}</p>
      <p class="data">
        ${ui.footer.builtFrom} at <span>${d.build.sha}</span> on ${stamp(d.build.date)}.
        <a href="/resume.json">${ui.footer.data}</a>
      </p>
    </div>
  </footer>`;
}
