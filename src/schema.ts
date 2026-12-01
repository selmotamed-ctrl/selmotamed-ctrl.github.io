import { z } from "zod";
import { ordinal } from "./lib/dates.ts";

/* ───────────── primitives ───────────── */

const PartialDate = z
  .string()
  .regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, 'expected "YYYY" or "YYYY-MM"');
const End = z.union([PartialDate, z.literal("present")]);
const Id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "expected kebab-case id");
const Url = z
  .string()
  .refine((u) => /^(https:\/\/|mailto:|tel:)/.test(u), "URL must be https:, mailto: or tel:");
const Text = z.string().trim().min(1);

export const Show = z.object({ site: z.boolean(), resume: z.boolean() }).strict();

const Link = z
  .object({ label: Text, url: Url, kind: z.enum(["web", "repo", "demo", "docs"]).optional() })
  .strict();

export const Metric = z.object({ value: Text, label: Text, note: z.string().optional() }).strict();

const DeriveKey = z.enum(["years", "languages", "companies", "projects"]);
const HeroStat = z
  .object({ value: z.union([Text, z.object({ derive: DeriveKey }).strict()]), label: Text })
  .strict();

/* ───────────── sections ───────────── */

const Project = z
  .object({
    id: Id,
    order: z.number(),
    tier: z.enum(["flagship", "featured", "standard"]),
    code: z.string().regex(/^[A-Z]+-\d{2}$/, 'expected e.g. "CASE-01" or "PRJ-03"'),
    title: Text,
    org: z.string().optional(),
    period: z.object({ start: PartialDate, end: End.optional() }).strict().optional(),
    status: z
      .enum(["production", "pilot", "pre-production", "open-source", "delivered", "design", "in-progress"])
      .optional(),
    tags: z.array(Text).min(1),
    stack: z.array(Text),
    summary: Text,
    caseStudy: z
      .object({
        role: Text,
        problem: Text,
        approach: z.array(z.object({ title: Text, text: Text }).strict()).min(4).max(10),
        outcome: Text,
        metrics: z.array(Metric).min(4).max(8),
        architecture: z
          .object({
            caption: z.string().optional(),
            layers: z
              .array(
                z
                  .object({
                    label: Text,
                    emphasis: z.boolean().optional(),
                    nodes: z.array(z.object({ name: Text, detail: z.string().optional() }).strict()).min(1),
                  })
                  .strict(),
              )
              .min(2),
          })
          .strict()
          .optional(),
        honesty: z.string().optional(),
      })
      .strict()
      .optional(),
    resumeBullets: z.array(Text).max(6),
    resumeLine: z.string().optional(),
    links: z.array(Link).optional(),
    show: Show,
  })
  .strict();

const Work = z
  .object({
    id: Id,
    order: z.number(),
    org: Text,
    role: Text,
    start: PartialDate,
    end: End,
    location: z.string().optional(),
    type: z.enum(["full-time", "contract", "part-time", "freelance"]).optional(),
    summary: Text,
    highlights: z.array(Text),
    resumeBullets: z.array(Text),
    resumeBulletCap: z.number().int().min(0).max(8).optional(),
    projectIds: z.array(Id),
    show: Show,
  })
  .strict();

const Education = z
  .object({
    institution: Text,
    area: Text,
    studyType: Text,
    start: PartialDate,
    end: PartialDate,
    show: Show,
  })
  .strict();

const SkillGroup = z
  .object({ id: Id, label: Text, order: z.number(), items: z.array(Text).min(1), resume: z.boolean() })
  .strict();

const Ui = z
  .object({
    nav: z.object({ work: Text, experience: Text, skills: Text, contact: Text, resume: Text, menu: Text }).strict(),
    hero: z
      .object({
        ctaWork: Text,
        ctaResume: Text,
        spec: z.array(z.object({ k: Text, v: Text }).strict()).min(2),
        stats: z.array(HeroStat).min(2).max(4),
      })
      .strict(),
    sections: z
      .object({
        flagship: z.object({ title: Text, sub: Text }).strict(),
        work: z.object({ title: Text, sub: Text }).strict(),
        experience: z.object({ title: Text, sub: Text }).strict(),
        skills: z.object({ title: Text, sub: Text }).strict(),
        contact: z.object({ title: Text, sub: Text }).strict(),
      })
      .strict(),
    caseStudy: z
      .object({ problem: Text, approach: Text, outcome: Text, metrics: Text, architecture: Text, stack: Text, role: Text })
      .strict(),
    filters: z.array(z.object({ tag: z.string(), label: Text }).strict()).min(2),
    status: z.record(z.string(), Text),
    concurrent: Text,
    copy: z.object({ copy: Text, copied: Text }).strict(),
    resume: z
      .object({
        title: Text,
        download: Text,
        viewWeb: Text,
        back: Text,
        headings: z
          .object({ summary: Text, skills: Text, experience: Text, projects: Text, education: Text, languages: Text })
          .strict(),
      })
      .strict(),
    footer: z.object({ builtFrom: Text, data: Text }).strict(),
    notFound: z.object({ title: Text, text: Text, home: Text }).strict(),
    themeToggle: Text,
    skip: Text,
  })
  .strict();

export const ProfileSchema = z
  .object({
    $schema: z.string().optional(),
    meta: z
      .object({
        siteUrl: z.string().regex(/^https:\/\/[^/]+$/, "siteUrl: https origin without trailing slash"),
        resumeFileName: z.string().regex(/^[A-Za-z0-9-]+\.pdf$/, "no spaces/special chars; must end in .pdf"),
        lang: z.literal("en"),
        careerStart: PartialDate,
        title: Text,
        description: Text,
        maxResumePages: z.number().int().min(1).max(3),
      })
      .strict(),
    basics: z
      .object({
        name: Text,
        givenName: Text,
        familyName: Text,
        initials: z.string().min(1).max(3),
        headline: Text,
        availability: z.object({ open: z.boolean(), text: Text }).strict().optional(),
        location: z.object({ city: Text, country: Text, countryCode: z.string().length(2) }).strict(),
        email: z.email(),
        phone: z.string().optional(),
        showPhone: Show,
        profiles: z
          .array(z.object({ network: Text, username: Text, url: Url, show: Show }).strict())
          .min(1),
        summary: z.object({ site: Text, resume: Text }).strict(),
      })
      .strict(),
    projects: z.array(Project).min(1),
    work: z.array(Work).min(1),
    education: z.array(Education),
    skills: z.array(SkillGroup).min(1),
    languages: z.array(z.object({ language: Text, fluency: Text }).strict()),
    ui: Ui,
  })
  .strict()
  .superRefine((p, ctx) => {
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });

    // unique ids
    const seen = new Map<string, number>();
    p.projects.forEach((pr, i) => {
      if (seen.has(pr.id)) issue(["projects", i, "id"], `duplicate project id "${pr.id}" (also projects[${seen.get(pr.id)}])`);
      seen.set(pr.id, i);
    });
    const codes = new Set<string>();
    p.projects.forEach((pr, i) => {
      if (codes.has(pr.code)) issue(["projects", i, "code"], `duplicate project code "${pr.code}"`);
      codes.add(pr.code);
    });
    const workIds = new Set<string>();
    p.work.forEach((w, i) => {
      if (workIds.has(w.id)) issue(["work", i, "id"], `duplicate work id "${w.id}"`);
      workIds.add(w.id);
    });

    // cross references
    p.work.forEach((w, i) =>
      w.projectIds.forEach((pid, j) => {
        if (!seen.has(pid)) issue(["work", i, "projectIds", j], `unknown project "${pid}"`);
      }),
    );

    // flagship rules
    const flagships = p.projects.filter((pr) => pr.tier === "flagship");
    if (flagships.length > 2) issue(["projects"], `at most 2 flagship projects (found ${flagships.length})`);
    p.projects.forEach((pr, i) => {
      if (pr.tier === "flagship" && !pr.caseStudy) issue(["projects", i, "caseStudy"], "flagship projects require a caseStudy");
    });

    // date sanity
    const now = ordinal("present");
    const checkRange = (path: (string | number)[], start: string, end?: string) => {
      if (ordinal(start) > now) issue([...path, "start"], `start date ${start} is in the future`);
      if (end && ordinal(end) < ordinal(start)) issue([...path, "end"], `end ${end} is before start ${start}`);
    };
    p.work.forEach((w, i) => checkRange(["work", i], w.start, w.end));
    p.education.forEach((e, i) => checkRange(["education", i], e.start, e.end));
    p.projects.forEach((pr, i) => pr.period && checkRange(["projects", i, "period"], pr.period.start, pr.period.end));

    // filters must reference real tags
    const tags = new Set(p.projects.flatMap((pr) => pr.tags));
    p.ui.filters.forEach((f, i) => {
      if (f.tag !== "all" && !tags.has(f.tag)) issue(["ui", "filters", i, "tag"], `no project has tag "${f.tag}"`);
    });

    // statuses must have labels
    p.projects.forEach((pr, i) => {
      if (pr.status && !p.ui.status[pr.status]) issue(["projects", i, "status"], `ui.status has no label for "${pr.status}"`);
    });

    if (!p.skills.some((s) => s.id === "languages")) issue(["skills"], 'a skill group with id "languages" is required (hero stat)');
  });

export type Profile = z.infer<typeof ProfileSchema>;
export type Project = Profile["projects"][number];
export type Work = Profile["work"][number];
export type SkillGroup = Profile["skills"][number];
export type MetricT = z.infer<typeof Metric>;

/** Non-fatal content lint (printed as warnings). */
export function lint(p: Profile): string[] {
  const warnings: string[] = [];
  const bullets: Array<[string, string]> = [
    ...p.projects.flatMap((pr, i) => pr.resumeBullets.map((b, j) => [`projects[${i}].resumeBullets[${j}]`, b] as [string, string])),
    ...p.work.flatMap((w, i) => w.resumeBullets.map((b, j) => [`work[${i}].resumeBullets[${j}]`, b] as [string, string])),
  ];
  for (const [path, b] of bullets) {
    if (b.length > 230) warnings.push(`${path}: ${b.length} chars (keep résumé bullets ≤ 230)`);
    if (/\.$/.test(b)) warnings.push(`${path}: ends with a period`);
    if (!/^[A-Z]/.test(b)) warnings.push(`${path}: should start with a capitalised action verb`);
  }
  p.work.forEach((w, i) => {
    if (/^\d{4}$/.test(w.start)) warnings.push(`work[${i}] (${w.org}): start "${w.start}" has no month`);
  });
  return warnings;
}
