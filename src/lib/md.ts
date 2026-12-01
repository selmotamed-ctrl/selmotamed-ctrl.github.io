import { escape, raw, type Safe } from "./html.ts";

/**
 * Markdown-lite for content strings. Supported, nothing else:
 *   **bold**   → <strong>
 *   `code`     → <code>
 *   [text](https://url) → <a href>
 * Everything else is escaped, so content can never inject markup.
 */
export function md(input: string): Safe {
  let out = escape(input);
  // code first so ** inside backticks stays literal
  const codes: string[] = [];
  out = out.replace(/`([^`]+)`/g, (_, c: string) => {
    codes.push(`<code>${c}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+|mailto:[^)\s]+)\)/g, (_, text: string, url: string) => {
    const external = url.startsWith("https://");
    return `<a href="${url}"${external ? ' rel="noopener" target="_blank"' : ""}>${text}</a>`;
  });
  out = out.replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]!);
  return raw(out);
}

/** Strip markdown-lite to plain text (for meta descriptions, JSON exports, PDF keyword checks). */
export function plain(input: string): string {
  return input
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1");
}
