// India TDS + GST calculators for vendor payouts and platform fees. Pure,
// deterministic, no external calls. INDICATIVE — rates/thresholds change by
// Finance Act; confirm with a CA before filing. All amounts in INR.

// --- GST on platform/service fees (standard 18% for recruitment services) ---
export const GST_RATE = 0.18;

export type GstResult = {
  taxable: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number; // taxable + tax
};

// interState true => single IGST; false => CGST + SGST split.
export function computeGst(taxable: number, interState = false): GstResult {
  const base = Math.max(0, taxable);
  const tax = round2(base * GST_RATE);
  if (interState) {
    return { taxable: base, cgst: 0, sgst: 0, igst: tax, total: round2(base + tax) };
  }
  const half = round2(tax / 2);
  return { taxable: base, cgst: half, sgst: round2(tax - half), igst: 0, total: round2(base + tax) };
}

// --- TDS (Tax Deducted at Source) ---
export type TdsSection = "194C" | "194J_professional" | "194J_technical";
export type PayeeType = "individual_huf" | "other";

// Base rates (with PAN). Without PAN, section 206AA forces 20%.
const TDS_RATES: Record<TdsSection, { individual_huf: number; other: number }> = {
  "194C": { individual_huf: 0.01, other: 0.02 },
  "194J_professional": { individual_huf: 0.1, other: 0.1 },
  "194J_technical": { individual_huf: 0.02, other: 0.02 },
};

// Annual thresholds below which no TDS is deducted.
export const TDS_THRESHOLDS: Record<TdsSection, number> = {
  "194C": 100000, // aggregate annual (single bill limit is 30,000)
  "194J_professional": 30000,
  "194J_technical": 30000,
};

export type TdsResult = {
  rate: number;
  tds: number;
  net: number; // amount paid after deduction
  deducted: boolean;
};

export function computeTds(opts: {
  section: TdsSection;
  amount: number; // taxable amount for this payout
  payeeType?: PayeeType;
  hasPan?: boolean;
  annualPaidSoFar?: number; // prior payments this FY, for threshold test
}): TdsResult {
  const amount = Math.max(0, opts.amount);
  const payeeType = opts.payeeType ?? "other";
  const hasPan = opts.hasPan ?? true;
  const prior = Math.max(0, opts.annualPaidSoFar ?? 0);

  // Threshold: no deduction until aggregate crosses the section limit.
  const crossed = prior + amount > TDS_THRESHOLDS[opts.section];
  if (!crossed) return { rate: 0, tds: 0, net: amount, deducted: false };

  const rate = hasPan ? TDS_RATES[opts.section][payeeType] : 0.2;
  const tds = round2(amount * rate);
  return { rate, tds, net: round2(amount - tds), deducted: true };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
