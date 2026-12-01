import { existsSync, statSync } from "node:fs";
import { join, normalize } from "node:path";

export interface ServeOptions {
  port?: number;
  /** Extra HTML injected before </body> (dev live-reload). */
  inject?: string;
  /** Extra route handler, checked first. */
  extra?: (req: Request) => Response | undefined | Promise<Response | undefined>;
}

/** Minimal static server for dist/ (used by build for PDF/OG rendering, by dev, and by checks). */
export function serveDir(dir: string, opts: ServeOptions = {}) {
  return Bun.serve({
    port: opts.port ?? 0,
    hostname: "127.0.0.1",
    async fetch(req) {
      const extra = await opts.extra?.(req);
      if (extra) return extra;
      const url = new URL(req.url);
      let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, "");
      let file = join(dir, path);
      if (!file.startsWith(dir)) return new Response("forbidden", { status: 403 });
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
      if (!existsSync(file)) {
        const nf = join(dir, "404.html");
        return existsSync(nf)
          ? new Response(Bun.file(nf), { status: 404, headers: { "content-type": "text/html; charset=utf-8" } })
          : new Response("not found", { status: 404 });
      }
      if (opts.inject && file.endsWith(".html")) {
        const text = (await Bun.file(file).text()).replace("</body>", `${opts.inject}</body>`);
        return new Response(text, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
      }
      return new Response(Bun.file(file), { headers: { "cache-control": "no-store" } });
    },
  });
}
