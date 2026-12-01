/**
 * Local preview with live reload.
 *
 *   bun run dev        full build once (incl. PDF), then rebuild on change without Chromium
 *   bun run preview    serve the current dist/ without watching
 *
 * Edits to content/ or src/ rebuild in ~100 ms. The PDF is regenerated on the first build and
 * whenever you press "p" + Enter in this terminal (or run `bun run build`).
 */
import { watch } from "node:fs";
import { join } from "node:path";
import { build, DIST, ROOT } from "./build.ts";
import { serveDir } from "./lib/serve.ts";
import { ContentError } from "../src/load.ts";

const args = new Set(process.argv.slice(2));
const port = Number(process.env.PORT ?? 4321);
const clients = new Set<ReadableStreamDefaultController<string>>();

const RELOAD = `<script>new EventSource("/__reload").onmessage=()=>location.reload()</script>`;

async function rebuild(pdf: boolean) {
  try {
    await build({ pdf, quiet: true });
    console.log(`  ✓ rebuilt${pdf ? " (with PDF)" : ""} ${new Date().toLocaleTimeString()}`);
    for (const c of clients) c.enqueue("data: reload\n\n");
  } catch (e) {
    console.error(e instanceof ContentError ? e.message : e);
  }
}

if (!args.has("--no-watch")) await rebuild(true);

const server = serveDir(DIST, {
  port,
  inject: args.has("--no-watch") ? undefined : RELOAD,
  extra: (req) => {
    if (new URL(req.url).pathname !== "/__reload") return;
    let ctl!: ReadableStreamDefaultController<string>;
    const stream = new ReadableStream<string>({
      start: (c) => void clients.add((ctl = c)),
      cancel: () => void clients.delete(ctl),
    });
    return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
  },
});
console.log(`\n  → http://localhost:${server.port}   (résumé: /resume/)\n`);

if (!args.has("--no-watch")) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  for (const dir of ["content", "src"]) {
    watch(join(ROOT, dir), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => rebuild(false), 80);
    });
  }
  console.log('  watching content/ and src/ — type "p" + Enter to regenerate the PDF');
  for await (const line of console) if (line.trim() === "p") await rebuild(true);
}
