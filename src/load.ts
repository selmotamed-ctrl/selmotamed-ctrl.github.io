import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { lint, ProfileSchema, type Profile } from "./schema.ts";

export const PROFILE_PATH = resolve(import.meta.dir, "../content/profile.json");

export class ContentError extends Error {}

/** Parse + validate a profile object. Throws ContentError with one line per issue (JSON path: message). */
export function validate(data: unknown): { profile: Profile; warnings: string[] } {
  const result = ProfileSchema.safeParse(data);
  if (!result.success) {
    const lines = result.error.issues.map((i) => `  ✗ ${formatPath(i.path)}: ${i.message}`);
    throw new ContentError(`content/profile.json is invalid (${lines.length} issue${lines.length > 1 ? "s" : ""}):\n${lines.join("\n")}`);
  }
  return { profile: result.data, warnings: lint(result.data) };
}

export function loadProfile(path = PROFILE_PATH): { profile: Profile; warnings: string[] } {
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, "utf8"));
  } catch (e) {
    throw new ContentError(`Could not read/parse ${path}: ${(e as Error).message}`);
  }
  return validate(json);
}

function formatPath(path: PropertyKey[]): string {
  if (!path.length) return "(root)";
  return path
    .map((p, i) => (typeof p === "number" ? `[${p}]` : i === 0 ? String(p) : `.${String(p)}`))
    .join("");
}
