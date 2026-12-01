/**
 * Progressive enhancement only. The page is complete without this file.
 * 1. theme toggle  2. project filters  3. copy email  4. active nav section
 */
const root = document.documentElement;

/* 1 ── theme */
const toggle = document.getElementById("theme-toggle");
const currentTheme = (): "light" | "dark" =>
  (root.dataset.theme as "light" | "dark" | undefined) ??
  (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
const syncToggle = () => toggle?.setAttribute("aria-pressed", String(currentTheme() === "dark"));
syncToggle();
toggle?.addEventListener("click", () => {
  const next = currentTheme() === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {}
  syncToggle();
});

/* 2 ── project filters */
const filters = document.querySelector<HTMLElement>("[data-filters]");
if (filters) {
  filters.hidden = false;
  const entries = Array.from(document.querySelectorAll<HTMLElement>(".index .entry"));
  const status = document.querySelector<HTMLElement>("[data-filter-status]");
  filters.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-filter]");
    if (!btn) return;
    const tag = btn.dataset.filter!;
    filters.querySelectorAll("[data-filter]").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
    let shown = 0;
    for (const el of entries) {
      const match = tag === "all" || (el.dataset.tags ?? "").split(" ").includes(tag);
      el.hidden = !match;
      if (match) shown++;
    }
    if (status) status.textContent = `${shown} project${shown === 1 ? "" : "s"} shown`;
  });
}

/* 3 ── copy email */
const copyStatus = document.querySelector<HTMLElement>("[data-copy-status]");
document.querySelectorAll<HTMLButtonElement>("[data-copy]").forEach((btn) => {
  if (!navigator.clipboard) return;
  btn.hidden = false;
  const label = btn.textContent;
  btn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.copy!);
      btn.textContent = btn.dataset.copiedLabel ?? "Copied";
      if (copyStatus) copyStatus.textContent = `${btn.dataset.copy} ${(btn.dataset.copiedLabel ?? "copied").toLowerCase()} to clipboard`;
      setTimeout(() => {
        btn.textContent = label;
        if (copyStatus) copyStatus.textContent = "";
      }, 2400);
    } catch {
      /* clipboard blocked: the mailto link still works */
    }
  });
});

/* 4 ── active nav section */
const navLinks = new Map(
  Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-nav]")).map((a) => [a.hash.slice(1), a]),
);
const sections = Array.from(navLinks.keys())
  .map((id) => document.getElementById(id))
  .filter((el): el is HTMLElement => !!el);
if ("IntersectionObserver" in window && sections.length) {
  const io = new IntersectionObserver(
    (records) => {
      for (const r of records) {
        if (!r.isIntersecting) continue;
        navLinks.forEach((a) => a.removeAttribute("aria-current"));
        navLinks.get(r.target.id)?.setAttribute("aria-current", "true");
      }
    },
    { rootMargin: "-40% 0px -55% 0px" },
  );
  sections.forEach((s) => io.observe(s));
}
