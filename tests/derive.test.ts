import { describe, expect, test } from "bun:test";
import { derive, selectBullets } from "../src/derive.ts";
import { loadProfile } from "../src/load.ts";
import { fmt, range, yearsSince } from "../src/lib/dates.ts";
import { toJsonResume } from "../src/export/jsonresume.ts";

const { profile } = loadProfile();
const build = { date: new Date("2026-12-01T00:00:00Z"), sha: "test" };

describe("dates", () => {
  test("formats partial dates and ranges", () => {
    expect(fmt("2025-05")).toBe("May 2025");
    expect(fmt("2026")).toBe("2026");
    expect(range("2025-05", "present")).toBe("May 2025 – Present");
  });
  test("whole years since", () => {
    expect(yearsSince("2019-04", new Date("2026-12-01T00:00:00Z"))).toBe(7);
    expect(yearsSince("2019-12", new Date("2026-11-01T00:00:00Z"))).toBe(6);
  });
});

describe("selectBullets", () => {
  test("own bullets first, then round-robin across projects, regrouped by project", () => {
    const out = selectBullets(["own"], [["a1", "a2", "a3"], ["b1", "b2"], ["c1"]], 6);
    expect(out).toEqual(["own", "a1", "a2", "b1", "b2", "c1"]);
  });
  test("respects the cap and dedupes", () => {
    expect(selectBullets([], [["x", "y"], ["x"]], 2)).toEqual(["x"]);
    expect(selectBullets([], [["a1", "a2"], ["b1"]], 2)).toEqual(["a1", "b1"]);
  });
});

describe("derive(profile)", () => {
  const d = derive(profile, build);

  test("computed hero stats come from the data", () => {
    expect(d.stats.years).toBe(7);
    expect(d.stats.languages).toBe(profile.skills.find((s) => s.id === "languages")!.items.length);
    expect(d.heroStats[0]!.value).toBe("7+");
  });

  test("flagships are split from the rest", () => {
    expect(d.flagships.map((p) => p.id)).toEqual(["payment-gateway", "voucher-platform"]);
    expect(d.others.every((p) => p.tier !== "flagship")).toBe(true);
  });

  test("the current role pulls bullets from both flagship projects", () => {
    const neom = d.resumeWork.find((w) => w.id === "neom")!;
    const pg = profile.projects.find((p) => p.id === "payment-gateway")!.resumeBullets;
    const vp = profile.projects.find((p) => p.id === "voucher-platform")!.resumeBullets;
    expect(neom.resumeBulletsResolved.length).toBeLessThanOrEqual(neom.resumeBulletCap!);
    expect(neom.resumeBulletsResolved).toContain(pg[0]!);
    expect(neom.resumeBulletsResolved).toContain(vp[0]!);
  });

  test("a one-month handover is not 'concurrent'", () => {
    expect(d.work.find((w) => w.id === "aramtech")!.concurrent).toBe(false);
    expect(d.work.find((w) => w.id === "neom")!.concurrent).toBe(true);
  });

  test("removing a project removes it everywhere (G2)", () => {
    const p2 = structuredClone(profile);
    p2.projects = p2.projects.filter((p) => p.id !== "textly");
    p2.work.forEach((w) => (w.projectIds = w.projectIds.filter((id) => id !== "textly")));
    const d2 = derive(p2, build);
    expect(d2.projects.some((p) => p.id === "textly")).toBe(false);
    expect(JSON.stringify(toJsonResume(d2))).not.toContain("whatsmeow");
  });

  test("JSON Resume export has the core sections", () => {
    const jr = toJsonResume(d);
    expect(Object.keys(jr)).toEqual(expect.arrayContaining(["basics", "work", "education", "skills", "projects"]));
    expect((jr.work as unknown[]).length).toBe(profile.work.filter((w) => w.show.resume).length);
  });
});
