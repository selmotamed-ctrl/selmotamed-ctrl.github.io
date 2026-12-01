import type { Profile, Project, Work } from "./schema.ts";
import { ordinal, yearsSince } from "./lib/dates.ts";

export interface PdfInfo {
  pages: number;
  bytes: number;
}

export interface BuildInfo {
  date: Date;
  sha: string;
}

export interface DerivedWork extends Work {
  /** Own bullets + bullets pulled from linked projects, capped. */
  resumeBulletsResolved: string[];
  /** True when this role overlaps another shown role. */
  concurrent: boolean;
  projects: Project[];
}

export interface Derived {
  profile: Profile;
  stats: { years: number; languages: number; companies: number; projects: number };
  heroStats: Array<{ value: string; label: string }>;
  projects: Project[]; // site-visible, ordered
  flagships: Project[];
  others: Project[];
  work: DerivedWork[]; // site-visible, ordered
  resumeWork: DerivedWork[];
  resumeProjects: Project[];
  skills: Profile["skills"];
  build: BuildInfo;
  pdf?: PdfInfo;
}

const byOrder = <T extends { order: number }>(a: T, b: T) => a.order - b.order;

/**
 * Pick bullets for a role: its own bullets first, then round-robin across the linked projects
 * (so every project gets representation before any gets a second bullet), then regroup by project
 * so the final list reads coherently.
 */
export function selectBullets(own: string[], projectBullets: string[][], cap: number): string[] {
  const picked: Array<{ p: number; i: number; text: string }> = [];
  own.slice(0, cap).forEach((text, i) => picked.push({ p: -1, i, text }));
  let round = 0;
  while (picked.length < cap) {
    let added = false;
    for (let p = 0; p < projectBullets.length && picked.length < cap; p++) {
      const text = projectBullets[p]![round];
      if (text !== undefined) {
        picked.push({ p, i: round, text });
        added = true;
      }
    }
    if (!added) break;
    round++;
  }
  const seen = new Set<string>();
  return picked
    .sort((a, b) => a.p - b.p || a.i - b.i)
    .map((x) => x.text)
    .filter((t) => (seen.has(t) ? false : (seen.add(t), true)));
}

export function derive(profile: Profile, build: BuildInfo, pdf?: PdfInfo): Derived {
  const projectsById = new Map(profile.projects.map((p) => [p.id, p]));
  const projects = profile.projects.filter((p) => p.show.site).sort(byOrder);

  const allWork = [...profile.work].sort(byOrder);
  const shownWork = allWork.filter((w) => w.show.site || w.show.resume);

  // ≥3 months of overlap counts as concurrent (a one-month handover between jobs does not)
  const overlaps = (a: Work, b: Work) =>
    Math.min(ordinal(a.end), ordinal(b.end)) - Math.max(ordinal(a.start), ordinal(b.start)) >= 2;

  const enrich = (w: Work, index: number): DerivedWork => {
    const linked = w.projectIds.map((id) => projectsById.get(id)!).filter(Boolean);
    const cap = w.resumeBulletCap ?? (index === 0 ? 6 : 3);
    const resumeBulletsResolved = selectBullets(
      w.resumeBullets,
      linked.filter((p) => p.show.resume).map((p) => p.resumeBullets),
      cap,
    );
    return {
      ...w,
      projects: linked,
      resumeBulletsResolved,
      concurrent: shownWork.some((o) => o.id !== w.id && overlaps(w, o)),
    };
  };

  const work = allWork.map(enrich);
  const languages = profile.skills.find((s) => s.id === "languages")!.items.length;
  const stats = {
    years: yearsSince(profile.meta.careerStart, build.date),
    languages,
    companies: new Set(work.filter((w) => w.show.site).map((w) => w.org)).size,
    projects: projects.length,
  };

  const statValue = (v: Profile["ui"]["hero"]["stats"][number]["value"]): string => {
    if (typeof v === "string") return v;
    switch (v.derive) {
      case "years":
        return `${stats.years}+`;
      case "languages":
        return String(stats.languages);
      case "companies":
        return String(stats.companies);
      case "projects":
        return String(stats.projects);
    }
  };

  return {
    profile,
    stats,
    heroStats: profile.ui.hero.stats.map((s) => ({ value: statValue(s.value), label: s.label })),
    projects,
    flagships: projects.filter((p) => p.tier === "flagship"),
    others: projects.filter((p) => p.tier !== "flagship"),
    work: work.filter((w) => w.show.site),
    resumeWork: work.filter((w) => w.show.resume),
    resumeProjects: profile.projects.filter((p) => p.show.resume && p.resumeLine).sort(byOrder),
    skills: [...profile.skills].sort(byOrder),
    build,
    pdf,
  };
}
