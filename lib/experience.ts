// Parse free-text work-experience strings to a month count. Pure, deterministic,
// no external calls. Handles "5 years", "3-5 yrs", "5+ years", "18 months",
// "2 yrs 6 mo", "fresher". Returns the minimum requirement in months (the floor
// of a range or a "+"), used for match filtering.

export type ExperienceParse = {
  minMonths: number | null;
  maxMonths: number | null; // null = open-ended ("+") or single value
  fresher: boolean;
};

const FRESHER = /\b(fresher|fresh\s*graduate|no\s+experience|0\s*years?|entry[\s-]?level)\b/i;

// Capture a year value or a "<low>-<high>" / "<low> to <high>" range before a
// year unit, plus an optional trailing "+". Months are captured separately.
const YEAR_RE = /(\d+(?:\.\d+)?)(?:\s*(?:[-–]|to)\s*(\d+(?:\.\d+)?))?\s*\+?\s*(?:years?|yrs?|y)\b/gi;
const MONTH_RE = /(\d+)\s*(?:months?|mos?|mo)\b/gi;

export function parseExperience(input: string | null | undefined): ExperienceParse {
  const text = (input ?? "").trim();
  if (!text) return { minMonths: null, maxMonths: null, fresher: false };
  if (FRESHER.test(text)) return { minMonths: 0, maxMonths: 0, fresher: true };

  const years: number[] = [];
  let m: RegExpExecArray | null;
  YEAR_RE.lastIndex = 0;
  while ((m = YEAR_RE.exec(text))) {
    years.push(parseFloat(m[1]) * 12);
    if (m[2] !== undefined) years.push(parseFloat(m[2]) * 12);
  }

  let extraMonths = 0;
  MONTH_RE.lastIndex = 0;
  while ((m = MONTH_RE.exec(text))) extraMonths += parseInt(m[1], 10);

  if (!years.length && extraMonths === 0) return { minMonths: null, maxMonths: null, fresher: false };

  // "5+ years" / "5 years and above" => open-ended max.
  const openEnded = /\+|and\s+above|or\s+more|minimum|at\s+least/i.test(text);

  if (years.length >= 2) {
    const sorted = [...years].sort((a, b) => a - b);
    return {
      minMonths: Math.round(sorted[0] + extraMonths),
      maxMonths: openEnded ? null : Math.round(sorted[sorted.length - 1] + extraMonths),
      fresher: false,
    };
  }
  const base = Math.round((years[0] ?? 0) + extraMonths);
  return { minMonths: base, maxMonths: openEnded ? null : base, fresher: false };
}

// Does a candidate's total months satisfy a job's parsed requirement?
export function meetsExperience(candidateMonths: number, requirement: ExperienceParse): boolean {
  if (requirement.minMonths == null) return true; // no stated requirement
  return candidateMonths >= requirement.minMonths;
}

export function formatMonths(months: number | null | undefined): string {
  if (months == null || months < 0) return "—";
  if (months === 0) return "Fresher";
  const y = Math.floor(months / 12);
  const mo = months % 12;
  return [y ? `${y}y` : "", mo ? `${mo}mo` : ""].filter(Boolean).join(" ") || "0mo";
}
