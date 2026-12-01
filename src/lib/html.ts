/**
 * Tiny XSS-safe templating.
 *
 *   html`<p>${userText}</p>`      → interpolations are HTML-escaped
 *   html`<ul>${items.map(i => html`<li>${i}</li>`)}</ul>`   → arrays are joined, nested Safe values pass through
 *   raw("<b>trusted</b>")         → explicitly trusted markup
 *   null / undefined / false      → render as empty string (handy for conditionals)
 */

export class Safe {
  constructor(readonly value: string) {}
  toString(): string {
    return this.value;
  }
}

export type Renderable = Safe | string | number | boolean | null | undefined | Renderable[];

const ESC: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

export function escape(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ESC[c]!);
}

export function raw(value: string): Safe {
  return new Safe(value);
}

function renderValue(v: Renderable): string {
  if (v === null || v === undefined || v === false || v === true) return "";
  if (v instanceof Safe) return v.value;
  if (Array.isArray(v)) return v.map(renderValue).join("");
  return escape(String(v));
}

export function html(strings: TemplateStringsArray, ...values: Renderable[]): Safe {
  let out = strings[0] ?? "";
  for (let i = 0; i < values.length; i++) {
    out += renderValue(values[i]!) + (strings[i + 1] ?? "");
  }
  return new Safe(out);
}

/** Join renderables with a (trusted) separator. */
export function join(items: Renderable[], sep: string): Safe {
  return new Safe(items.map(renderValue).filter(Boolean).join(sep));
}

/** Render to a string (for writing files). */
export function render(v: Renderable): string {
  return renderValue(v);
}

/** Build a class attribute value from conditional parts. */
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
