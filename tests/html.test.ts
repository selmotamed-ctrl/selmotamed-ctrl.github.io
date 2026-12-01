import { describe, expect, test } from "bun:test";
import { escape, html, join, raw, render } from "../src/lib/html.ts";
import { md, plain } from "../src/lib/md.ts";

describe("html``", () => {
  test("escapes interpolated text", () => {
    expect(render(html`<p>${"<script>alert(1)</script>"}</p>`)).toBe("<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
  });
  test("escapes attribute breakouts", () => {
    expect(render(html`<a title="${'x" onmouseover="alert(1)'}">`)).toBe('<a title="x&quot; onmouseover=&quot;alert(1)">');
    expect(escape("'&")).toBe("&#39;&amp;");
  });
  test("nests Safe values and joins arrays", () => {
    const items = ["a", "<b>"];
    expect(render(html`<ul>${items.map((i) => html`<li>${i}</li>`)}</ul>`)).toBe("<ul><li>a</li><li>&lt;b&gt;</li></ul>");
  });
  test("null / undefined / booleans render empty, 0 renders", () => {
    expect(render(html`[${null}${undefined}${false}${true}${0}]`)).toBe("[0]");
  });
  test("raw() passes through; join() uses a trusted separator", () => {
    expect(render(html`${raw("<b>x</b>")}`)).toBe("<b>x</b>");
    expect(render(join(["a", null, "<c>"], " | "))).toBe("a | &lt;c&gt;");
  });
});

describe("md-lite", () => {
  test("bold, code, https links", () => {
    expect(render(md("**bold** and `x<y` and [site](https://example.com)"))).toBe(
      '<strong>bold</strong> and <code>x&lt;y</code> and <a href="https://example.com" rel="noopener" target="_blank">site</a>',
    );
  });
  test("cannot inject markup", () => {
    expect(render(md("<img src=x onerror=alert(1)>"))).toBe("&lt;img src=x onerror=alert(1)&gt;");
  });
  test("non-https links stay as text", () => {
    expect(render(md("[x](javascript:alert(1))"))).toBe("[x](javascript:alert(1))");
  });
  test("** inside code is literal", () => {
    expect(render(md("`a**b**c`"))).toBe("<code>a**b**c</code>");
  });
  test("plain() strips formatting", () => {
    expect(plain("**a** `b` [c](https://d.e)")).toBe("a b c");
  });
});
