import type { Derived } from "../derive.ts";
import { plain } from "../lib/md.ts";

/** schema.org ProfilePage + Person (https://developers.google.com/search/docs/appearance/structured-data/profile-page) */
export function jsonLd(d: Derived): object {
  const { basics, meta, education, skills } = d.profile;
  const current = d.work.find((w) => w.end === "present");
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: `${meta.siteUrl}/`,
    dateModified: d.build.date.toISOString(),
    mainEntity: {
      "@type": "Person",
      "@id": `${meta.siteUrl}/#person`,
      name: basics.name,
      givenName: basics.givenName,
      familyName: basics.familyName,
      jobTitle: basics.headline,
      description: plain(basics.summary.site),
      email: `mailto:${basics.email}`,
      url: `${meta.siteUrl}/`,
      image: `${meta.siteUrl}/og.png`,
      address: { "@type": "PostalAddress", addressLocality: basics.location.city, addressCountry: basics.location.countryCode },
      sameAs: basics.profiles.filter((p) => p.show.site).map((p) => p.url),
      knowsAbout: skills.filter((s) => s.id !== "embedded").flatMap((s) => s.items).slice(0, 40),
      alumniOf: education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
      ...(current ? { worksFor: { "@type": "Organization", name: current.org } } : {}),
    },
  };
}

/** JSON for a <script> element: escape "<" so "</script>" can never terminate it. */
export function scriptJson(obj: object): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}
