// India statutory payroll figures. Pure, deterministic, no external calls.
// INDICATIVE ONLY — rates/ceilings change by notification and some components
// (Professional Tax) are state-specific. Use for cost-to-company estimates and
// quotes, not as a payroll system of record. All amounts in INR.

// --- EPF (Employees' Provident Fund) ---
// Employee: 12% of PF wage (basic + DA). Employer: 12% split — EPS 8.33% of
// min(PF wage, 15000), EPF the remainder. The 15,000 ceiling applies to the EPS
// portion; employer EPF contribution tops up so the total employer share is 12%.
export const EPF_WAGE_CEILING = 15000;

export type EpfResult = {
  employee: number; // employee PF contribution
  employerEpf: number; // employer share going to EPF
  employerEps: number; // employer share going to EPS (pension)
  employerTotal: number;
};

export function epf(pfWage: number): EpfResult {
  const w = Math.max(0, pfWage);
  const employee = round2(w * 0.12);
  const epsBase = Math.min(w, EPF_WAGE_CEILING);
  const employerEps = round2(epsBase * 0.0833);
  const employerTotal = round2(w * 0.12);
  const employerEpf = round2(employerTotal - employerEps);
  return { employee, employerEpf, employerEps, employerTotal };
}

// --- ESI (Employees' State Insurance) ---
// Applies only when gross monthly wage <= 21,000. Employee 0.75%, employer 3.25%.
export const ESI_WAGE_CEILING = 21000;

export type EsiResult = { applicable: boolean; employee: number; employer: number };

export function esi(grossMonthly: number): EsiResult {
  const g = Math.max(0, grossMonthly);
  if (g > ESI_WAGE_CEILING) return { applicable: false, employee: 0, employer: 0 };
  // ESI rounds each contribution UP to the next rupee.
  return { applicable: true, employee: Math.ceil(g * 0.0075), employer: Math.ceil(g * 0.0325) };
}

// --- Professional Tax (indicative Maharashtra monthly slab) ---
// State-specific; this is the common Maharashtra schedule. Feb has the ₹300 top
// slab (annual cap ₹2,500). Callers should localise per state.
export function professionalTaxMaharashtra(grossMonthly: number, month?: number): number {
  const g = Math.max(0, grossMonthly);
  if (g <= 7500) return 0;
  if (g <= 10000) return 175;
  // Above 10,000: ₹200, except ₹300 in February (month index 2).
  return month === 2 ? 300 : 200;
}

// --- Gratuity (Payment of Gratuity Act) ---
// Payable at >= 5 years of continuous service: (15/26) * last monthly wage
// (basic+DA) * completed years. A part-year > 6 months rounds up to a full year.
export function gratuity(lastMonthlyWage: number, years: number, months = 0): number {
  const w = Math.max(0, lastMonthlyWage);
  let completed = Math.max(0, Math.floor(years));
  if (months > 6) completed += 1;
  if (completed < 5) return 0;
  return round2((15 / 26) * w * completed);
}

// --- Cost to company roll-up (employer-side statutory on top of gross) ---
export type CtcResult = {
  grossAnnual: number;
  employerEpfAnnual: number;
  employerEsiAnnual: number;
  ctcAnnual: number;
};

export function monthlyToCtc(opts: { grossMonthly: number; pfWage: number }): CtcResult {
  const grossAnnual = round2(opts.grossMonthly * 12);
  const employerEpfAnnual = round2(epf(opts.pfWage).employerTotal * 12);
  const employerEsiAnnual = round2(esi(opts.grossMonthly).employer * 12);
  return {
    grossAnnual,
    employerEpfAnnual,
    employerEsiAnnual,
    ctcAnnual: round2(grossAnnual + employerEpfAnnual + employerEsiAnnual),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
