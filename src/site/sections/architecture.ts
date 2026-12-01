import type { Project } from "../../schema.ts";
import { html } from "../../lib/html.ts";

type Arch = NonNullable<NonNullable<Project["caseStudy"]>["architecture"]>;

/**
 * Layered architecture diagram rendered purely from data: each layer is a row,
 * nodes are boxes, the emphasised layer is highlighted. Native <details> = no JS.
 */
export function architecture(a: Arch, label: string, open: boolean) {
  return html`<details class="arch"${open ? html` open` : ""}>
    <summary><span>${label}</span></summary>
    <figure class="layers">
      <ol class="layers__list" role="list">
        ${a.layers.map(
          (l) => html`<li class="layer${l.emphasis ? " layer--em" : ""}">
            <span class="layer__label">${l.label}</span>
            <ul class="layer__nodes" role="list">
              ${l.nodes.map((n) => html`<li class="node"><span class="node__name">${n.name}</span>${n.detail && html`<span class="node__detail">${n.detail}</span>`}</li>`)}
            </ul>
          </li>`,
        )}
      </ol>
      ${a.caption && html`<figcaption>${a.caption}</figcaption>`}
    </figure>
  </details>`;
}
