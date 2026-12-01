import type { Derived } from "../../derive.ts";
import { html } from "../../lib/html.ts";
import { downloadButton } from "../shared.ts";

export function nav(d: Derived) {
  const { ui, basics } = d.profile;
  const links = [
    ["#work", ui.nav.work],
    ["#experience", ui.nav.experience],
    ["#skills", ui.nav.skills],
    ["#contact", ui.nav.contact],
  ] as const;
  return html`<header class="nav">
    <div class="wrap nav__in">
      <a class="brand" href="#top">
        <span class="brand__mark" aria-hidden="true">${basics.initials}</span>
        <span class="brand__name">${basics.name}</span>
      </a>
      <nav class="nav__links" aria-label="Primary">
        <ul role="list">
          ${links.map(([href, label]) => html`<li><a href="${href}" data-nav>${label}</a></li>`)}
        </ul>
      </nav>
      <div class="nav__actions">
        <button class="icon-btn" id="theme-toggle" type="button" aria-pressed="false" aria-label="${ui.themeToggle}">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5" />
            <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" />
          </svg>
        </button>
        ${downloadButton(d, ui.nav.resume, "sm")}
      </div>
    </div>
  </header>`;
}
