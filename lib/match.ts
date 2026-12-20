// Deterministic candidate↔job match scoring.
// No protected characteristics (gender, dob, name) are ever used as inputs.

const STOP = new Set([
  "the", "and", "for", "with", "a", "an", "to", "of", "in", "on", "at", "or", "is",
  "we", "you", "our", "your", "job", "role", "work", "experience", "years", "year",
  "strong", "good", "must", "plus", "etc", "will", "be", "as",
]);

export function tokenize(text: string): Set<string> {
  return new Set(
    (text || "")
      .toLowerCase()
      .replace(/[^a-z0-9+#.\s]/g, " ")
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2 && !STOP.has(t))
  );
}

export type MatchJob = { title: string; description: string | null; location: string | null };
export type MatchCandidate = { domain: string | null; visa_status: string | null; location?: string | null };

export type MatchResult = { score: number; reasons: string[]; gaps: string[] };

// Job skill terms the candidate's domain does not cover. Drops pure numbers.
export function skillGaps(job: MatchJob, candidate: MatchCandidate, limit = 8): string[] {
  const jobTokens = tokenize(`${job.title} ${job.description ?? ""}`);
  const candTokens = tokenize(candidate.domain ?? "");
  const gaps: string[] = [];
  for (const t of jobTokens) {
    if (!candTokens.has(t) && !/^\d+$/.test(t)) gaps.push(t);
    if (gaps.length >= limit) break;
  }
  return gaps;
}

// Returns 0–100 with human-readable reasons. Pure function.
export function scoreMatch(job: MatchJob, candidate: MatchCandidate): MatchResult {
  const jobTokens = tokenize(`${job.title} ${job.description ?? ""}`);
  const candTokens = tokenize(candidate.domain ?? "");
  const reasons: string[] = [];

  let score = 0;

  // 1. Skill/domain keyword overlap (up to 70 points).
  const overlap: string[] = [];
  for (const t of candTokens) if (jobTokens.has(t)) overlap.push(t);
  if (candTokens.size > 0) {
    const ratio = overlap.length / candTokens.size;
    const pts = Math.round(ratio * 70);
    score += pts;
    if (overlap.length) reasons.push(`Matches ${overlap.length} skill term(s): ${overlap.slice(0, 6).join(", ")}`);
  }

  // 2. Location match (up to 20 points).
  if (job.location && candidate.location) {
    const jl = job.location.toLowerCase().trim();
    const cl = candidate.location.toLowerCase().trim();
    if (jl && cl && (jl.includes(cl) || cl.includes(jl))) {
      score += 20;
      reasons.push(`Location match: ${candidate.location}`);
    } else if (/remote/.test(jl)) {
      score += 10;
      reasons.push("Role is remote");
    }
  } else if (job.location && /remote/.test(job.location.toLowerCase())) {
    score += 10;
    reasons.push("Role is remote");
  }

  // 3. Work authorisation present (up to 10 points) — presence only, not type-ranked.
  if (candidate.visa_status && candidate.visa_status.trim()) {
    score += 10;
    reasons.push(`Work authorisation on file: ${candidate.visa_status}`);
  }

  score = Math.max(0, Math.min(100, score));
  if (!reasons.length) reasons.push("No overlapping signals");
  return { score, reasons, gaps: skillGaps(job, candidate) };
}
