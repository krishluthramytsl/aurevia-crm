// Normalise free-text India salary strings to a canonical annual INR amount.
// Pure, deterministic, no external calls. Handles LPA, lakh/crore, "k", monthly
// vs annual, ranges ("8-12 LPA"), and currency symbols. Returns null when nothing
// numeric is found. Used for salary filters and match scoring, not for display.

export type SalaryParse = {
  annualMin: number | null;
  annualMax: number | null;
  period: "annual" | "monthly" | "unknown";
};

const MONTH_HINT = /(per\s*month|\/\s*month|p\.?m\.?|monthly|a\s*month)/i;
const ANNUM_HINT = /(per\s*annum|\/\s*year|p\.?a\.?|annual|lpa|a\s*year)/i;

// Parse one number with an optional lakh/crore/k suffix into a plain rupee amount.
function scaleNumber(raw: string, suffix: string): number {
  const n = parseFloat(raw.replace(/,/g, ""));
  if (!isFinite(n)) return NaN;
  const s = suffix.toLowerCase();
  if (s.startsWith("cr") || s === "crore" || s === "crores") return n * 10_000_000;
  if (s.startsWith("l") || s === "lac" || s === "lakh" || s === "lakhs" || s === "lac") return n * 100_000;
  if (s === "k") return n * 1_000;
  return n;
}

export function parseSalary(input: string | null | undefined): SalaryParse {
  const text = (input ?? "").trim();
  if (!text) return { annualMin: null, annualMax: null, period: "unknown" };

  // "lpa" implies both annual and a lakh scale even when no explicit suffix is attached.
  const lpa = /\blpa\b/i.test(text);
  const period: SalaryParse["period"] = ANNUM_HINT.test(text) || lpa
    ? "annual"
    : MONTH_HINT.test(text)
      ? "monthly"
      : "unknown";

  // Grab up to two numbers, each with an optional scale word/letter.
  const re = /(\d+(?:[.,]\d+)?)\s*(crores?|cr|lakhs?|lac|l|k)?/gi;
  const nums: number[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) && nums.length < 2) {
    let scaled = scaleNumber(m[1], m[2] ?? "");
    if (!isFinite(scaled)) continue;
    // Bare number with "lpa" and no suffix: treat as lakh (e.g. "12 LPA" = 12,00,000).
    if (lpa && !m[2]) scaled = scaled * 100_000;
    nums.push(scaled);
  }
  if (!nums.length) return { annualMin: null, annualMax: null, period };

  let min = Math.min(...nums);
  let max = Math.max(...nums);
  // Monthly -> annual.
  if (period === "monthly") {
    min *= 12;
    max *= 12;
  }
  return { annualMin: Math.round(min), annualMax: Math.round(max), period };
}

// Compact display: 1850000 -> "₹18.5 LPA", 900000 -> "₹9 LPA".
export function formatAnnualInr(amount: number | null | undefined): string {
  if (amount == null || !isFinite(amount) || amount <= 0) return "—";
  const lpa = amount / 100_000;
  const n = lpa % 1 === 0 ? String(lpa) : lpa.toFixed(1);
  return `₹${n} LPA`;
}

// Do two annual ranges overlap? Open-ended sides (null) count as unbounded.
export function salaryOverlaps(
  a: Pick<SalaryParse, "annualMin" | "annualMax">,
  b: Pick<SalaryParse, "annualMin" | "annualMax">,
): boolean {
  const aMin = a.annualMin ?? 0;
  const aMax = a.annualMax ?? Number.POSITIVE_INFINITY;
  const bMin = b.annualMin ?? 0;
  const bMax = b.annualMax ?? Number.POSITIVE_INFINITY;
  return aMin <= bMax && bMin <= aMax;
}
