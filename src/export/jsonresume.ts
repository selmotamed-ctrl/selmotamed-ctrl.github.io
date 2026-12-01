import type { Derived } from "../derive.ts";
import { plain } from "../lib/md.ts";

/** Map the profile to JSON Resume v1 (https://jsonresume.org/schema). Dates become YYYY-MM or YYYY. */
export function toJsonResume(d: Derived): Record<string, unknown> {
  const { basics, meta, education, languages } = d.profile;
  const date = (v: string) => (v === "present" ? undefined : v);
  return {
    $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
    basics: {
      name: basics.name,
      label: basics.headline,
      email: basics.email,
      ...(basics.phone && basics.showPhone.resume ? { phone: basics.phone } : {}),
      url: `${meta.siteUrl}/`,
      summary: plain(basics.summary.resume),
      location: { city: basics.location.city, countryCode: basics.location.countryCode },
      profiles: basics.profiles.map((p) => ({ network: p.network, username: p.username, url: p.url })),
    },
    work: d.resumeWork.map((w) => ({
      name: w.org,
      position: w.role,
      startDate: w.start,
      ...(date(w.end) ? { endDate: date(w.end) } : {}),
      summary: plain(w.summary),
      highlights: w.resumeBulletsResolved.map(plain),
    })),
    education: education
      .filter((e) => e.show.resume)
      .map((e) => ({ institution: e.institution, area: e.area, studyType: e.studyType, startDate: e.start, endDate: e.end })),
    skills: d.skills.filter((s) => s.resume).map((s) => ({ name: s.label, keywords: s.items })),
    languages: languages.map((l) => ({ language: l.language, fluency: l.fluency })),
    projects: d.projects
      .filter((p) => p.show.resume)
      .map((p) => ({
        name: p.title,
        description: plain(p.summary),
        highlights: (p.caseStudy?.approach.map((a) => a.title) ?? p.resumeBullets).map(plain),
        keywords: p.stack,
        ...(p.period ? { startDate: p.period.start, ...(date(p.period.end ?? "present") ? { endDate: p.period.end } : {}) } : {}),
        ...(p.links?.[0] ? { url: p.links[0].url } : {}),
        ...(p.org ? { entity: p.org } : {}),
      })),
    meta: { canonical: `${meta.siteUrl}/resume.json`, version: d.build.sha, lastModified: d.build.date.toISOString() },
  };
}
