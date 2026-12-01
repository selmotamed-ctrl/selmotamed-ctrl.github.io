import type { Derived } from "../derive.ts";
import type { Project } from "../schema.ts";
import { html, type Safe } from "../lib/html.ts";
import { stamp } from "../lib/dates.ts";

export const resumeHref = (d: Derived) => `/${d.profile.meta.resumeFileName}`;

export function formatBytes(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** "PDF, 2 pages, 104 KB" (falls back to "PDF" before the PDF exists in pass 1 / dev). */
export function pdfMeta(d: Derived): string {
  if (!d.pdf) return "PDF";
  return `PDF, ${d.pdf.pages} page${d.pdf.pages === 1 ? "" : "s"}, ${formatBytes(d.pdf.bytes)}`;
}

export function updated(d: Derived): string {
  return `Updated ${stamp(d.build.date)}`;
}

/** The download link. `variant` picks the visual weight; the accessible name always includes the file meta. */
export function downloadButton(d: Derived, label: string, variant: "hi" | "plain" | "sm" = "hi"): Safe {
  const cls = variant === "sm" ? "btn btn--hi btn--sm" : variant === "hi" ? "btn btn--hi" : "btn";
  return html`<a class="${cls}" href="${resumeHref(d)}" download type="application/pdf"
    >${label} <span class="btn__meta data">${variant === "sm" ? "PDF" : pdfMeta(d)}</span></a
  >`;
}

export function statusStamp(d: Derived, p: Project, size: "lg" | "sm" = "lg"): Safe {
  if (!p.status) return html``;
  return html`<span class="stamp stamp--${size}">${d.profile.ui.status[p.status]}</span>`;
}

export function stackList(items: string[], label: string): Safe {
  return html`<ul class="stack" role="list" aria-label="${label}">
    ${items.map((s) => html`<li>${s}</li>`)}
  </ul>`;
}
