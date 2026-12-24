// Heuristic fraud scoring for job postings. Pure, deterministic, no external calls.
// Flags common India job-scam patterns (registration/security fees, off-platform
// contact, pay-to-work, unrealistic pay, urgency). A score is advisory only — it
// supports human moderation, it does not auto-reject.

export type ScamSignal = {
  code: string;
  weight: number; // points added to the risk score
  label: string;
};

export type ScamResult = {
  score: number; // 0-100, clamped
  risk: "low" | "medium" | "high";
  signals: ScamSignal[];
};

// Phrases that demand money from a candidate — the strongest fraud signal in India.
const FEE_PATTERNS: [RegExp, string][] = [
  [/registration\s+(fee|charge|amount)/i, "Asks for a registration fee"],
  [/security\s+deposit/i, "Asks for a security deposit"],
  [/refundable\s+(fee|deposit|amount)/i, "Mentions a 'refundable' fee"],
  [/pay\s+(?:rs\.?|inr|₹)?\s*\d/i, "Asks the candidate to pay money"],
  [/training\s+(fee|charge)/i, "Charges a training fee"],
  [/processing\s+(fee|charge)/i, "Charges a processing fee"],
];

// Pressure / off-platform / too-good-to-be-true language.
const SOFT_PATTERNS: [RegExp, string][] = [
  [/\b(whats ?app|telegram)\b/i, "Pushes contact to WhatsApp/Telegram"],
  [/\bwork from home\b.*\b(daily|weekly)\s+(payout|payment)/i, "WFH with daily/weekly payout claim"],
  [/\bno\s+(interview|experience|qualification)\b/i, "Claims no interview/experience needed"],
  [/\b(urgent|immediate)\s+joining\b/i, "Urgency pressure"],
  [/\bearn\s+(?:up ?to\s+)?(?:rs\.?|inr|₹)?\s*\d/i, "Headline earnings claim"],
  [/\blimited\s+(seats|vacancies|slots)\b/i, "Artificial scarcity"],
  [/\bpart[\s-]?time\b.*\bper\s+(day|hour)\b/i, "Part-time per-day/hour lure"],
];

// Free/personal email domains used where a company address is expected.
const PERSONAL_EMAIL = /@(gmail|yahoo|outlook|hotmail|rediffmail|protonmail)\.(com|in|co\.in)/i;

export type JobLike = {
  title?: string | null;
  description?: string | null;
  contactEmail?: string | null;
  minRate?: number | null;
  maxRate?: number | null;
};

export function scoreJobPosting(job: JobLike): ScamResult {
  const text = `${job.title ?? ""}\n${job.description ?? ""}`;
  const signals: ScamSignal[] = [];

  for (const [re, label] of FEE_PATTERNS) {
    if (re.test(text)) signals.push({ code: "fee", weight: 40, label });
  }
  for (const [re, label] of SOFT_PATTERNS) {
    if (re.test(text)) signals.push({ code: "soft", weight: 12, label });
  }
  if (job.contactEmail && PERSONAL_EMAIL.test(job.contactEmail)) {
    signals.push({ code: "email", weight: 15, label: "Contact uses a personal email domain" });
  }
  // Implausible pay: a max monthly rate far above a plausible ceiling with a low floor.
  const max = job.maxRate ?? 0;
  const min = job.minRate ?? 0;
  if (max > 500000 && (min === 0 || max > min * 10)) {
    signals.push({ code: "pay", weight: 20, label: "Pay range is implausibly high/wide" });
  }

  const score = Math.min(100, signals.reduce((s, x) => s + x.weight, 0));
  const risk: ScamResult["risk"] = score >= 40 ? "high" : score >= 18 ? "medium" : "low";
  return { score, risk, signals };
}

// Convenience: does this posting cross the auto-hold threshold for moderation?
export const SCAM_HOLD_THRESHOLD = 40;
export function shouldHoldForReview(job: JobLike): boolean {
  return scoreJobPosting(job).score >= SCAM_HOLD_THRESHOLD;
}
