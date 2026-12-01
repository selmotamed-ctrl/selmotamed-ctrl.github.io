import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { ContentError, PROFILE_PATH, validate } from "../src/load.ts";

const real = () => JSON.parse(readFileSync(PROFILE_PATH, "utf8"));

/** Validate a mutated copy of the real profile and return the error text. */
function errorFor(mutate: (p: any) => void): string {
  const p = real();
  mutate(p);
  try {
    validate(p);
  } catch (e) {
    expect(e).toBeInstanceOf(ContentError);
    return (e as Error).message;
  }
  throw new Error("expected validation to fail");
}

describe("content/profile.json", () => {
  test("the real profile is valid", () => {
    expect(() => validate(real())).not.toThrow();
  });

  test("duplicate project id", () => {
    expect(errorFor((p) => (p.projects[1].id = p.projects[0].id))).toContain('projects[1].id: duplicate project id "payment-gateway"');
  });
  test("unknown project reference", () => {
    expect(errorFor((p) => (p.work[0].projectIds[0] = "vouchr-platform"))).toContain('work[0].projectIds[0]: unknown project "vouchr-platform"');
  });
  test("malformed date", () => {
    expect(errorFor((p) => (p.work[1].start = "2026-13"))).toContain("work[1].start");
  });
  test("end before start", () => {
    expect(errorFor((p) => (p.work[3].end = "2020-01"))).toContain("work[3].end: end 2020-01 is before start");
  });
  test("future start date", () => {
    expect(errorFor((p) => (p.work[2].start = "2999-01"))).toContain("is in the future");
  });
  test("flagship without case study", () => {
    expect(errorFor((p) => delete p.projects[0].caseStudy)).toContain("projects[0].caseStudy: flagship projects require a caseStudy");
  });
  test("non-https URL", () => {
    expect(errorFor((p) => (p.basics.profiles[0].url = "http://linkedin.com/x"))).toContain("basics.profiles[0].url");
  });
  test("résumé file name with spaces", () => {
    expect(errorFor((p) => (p.meta.resumeFileName = "My Resume.pdf"))).toContain("meta.resumeFileName");
  });
  test("unknown keys are rejected (typo protection)", () => {
    expect(errorFor((p) => (p.projects[0].sumary = "typo"))).toContain("projects[0]");
  });
  test("filter tag that no project has", () => {
    expect(errorFor((p) => p.ui.filters.push({ tag: "gamedev", label: "Games" }))).toContain('no project has tag "gamedev"');
  });
  test("reports every issue, not just the first", () => {
    const msg = errorFor((p) => {
      p.work[0].projectIds[0] = "nope";
      p.meta.resumeFileName = "x y.pdf";
    });
    expect(msg).toContain("(2 issues)");
  });
});
