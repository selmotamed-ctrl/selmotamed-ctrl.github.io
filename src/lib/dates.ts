/** Dates in content are "YYYY" or "YYYY-MM". "present" means ongoing. */
export type PartialDate = string;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function parse(d: PartialDate): { year: number; month?: number } {
  const [y, m] = d.split("-");
  return { year: Number(y), month: m ? Number(m) : undefined };
}

/** Comparable number: YYYY-MM → year*12+month-1; YYYY → year*12 (January). */
export function ordinal(d: PartialDate | "present", now = new Date()): number {
  if (d === "present") return now.getUTCFullYear() * 12 + now.getUTCMonth();
  const { year, month } = parse(d);
  return year * 12 + (month ? month - 1 : 0);
}

export function fmt(d: PartialDate | "present"): string {
  if (d === "present") return "Present";
  const { year, month } = parse(d);
  return month ? `${MONTHS[month - 1]} ${year}` : String(year);
}

export function range(start: PartialDate, end?: PartialDate | "present"): string {
  if (!end) return fmt(start);
  return `${fmt(start)} – ${fmt(end)}`;
}

/** Whole years elapsed since a date (floored). */
export function yearsSince(d: PartialDate, now = new Date()): number {
  return Math.floor((ordinal("present", now) - ordinal(d)) / 12);
}

/** "01 Dec 2026" */
export function stamp(date: Date): string {
  const dd = String(date.getUTCDate()).padStart(2, "0");
  return `${dd} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}
