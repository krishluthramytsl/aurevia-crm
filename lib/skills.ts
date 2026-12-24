// Skill canonicalisation + overlap scoring. Pure, deterministic, no external
// calls. Maps common aliases to a canonical skill name so candidate and job
// skill lists can be compared fairly. The alias table is intentionally small and
// extendable; unknown skills pass through normalised (trimmed, lower-cased).

const ALIASES: Record<string, string> = {
  js: "javascript",
  "java script": "javascript",
  ecmascript: "javascript",
  ts: "typescript",
  reactjs: "react",
  "react.js": "react",
  nextjs: "next.js",
  "node": "node.js",
  nodejs: "node.js",
  py: "python",
  golang: "go",
  postgres: "postgresql",
  psql: "postgresql",
  k8s: "kubernetes",
  "c sharp": "c#",
  csharp: "c#",
  "dot net": ".net",
  dotnet: ".net",
  ml: "machine learning",
  ai: "artificial intelligence",
  "gen ai": "generative ai",
  genai: "generative ai",
  aws: "amazon web services",
  gcp: "google cloud",
  "rest api": "rest",
  restful: "rest",
};

// Normalise a single skill token to its canonical form.
export function canonicalSkill(raw: string): string {
  const s = raw.trim().toLowerCase().replace(/\s+/g, " ");
  return ALIASES[s] ?? s;
}

// Split a free-text or comma/pipe/newline list into canonical, de-duped skills.
export function parseSkills(input: string | null | undefined): string[] {
  const text = (input ?? "").trim();
  if (!text) return [];
  const parts = text.split(/[,;|\n/]+/).map((p) => canonicalSkill(p)).filter(Boolean);
  return [...new Set(parts)];
}

export type SkillMatch = {
  matched: string[];
  missing: string[]; // required skills the candidate lacks
  extra: string[]; // candidate skills not required
  score: number; // 0-100 = matched / required
};

// Compare a candidate's skills against a job's required skills.
export function matchSkills(candidate: string[] | string, required: string[] | string): SkillMatch {
  const cand = new Set(Array.isArray(candidate) ? candidate.map(canonicalSkill) : parseSkills(candidate));
  const req = Array.isArray(required) ? required.map(canonicalSkill) : parseSkills(required);
  const reqSet = new Set(req);

  const matched = req.filter((r) => cand.has(r));
  const missing = req.filter((r) => !cand.has(r));
  const extra = [...cand].filter((c) => !reqSet.has(c));
  const score = req.length === 0 ? 0 : Math.round((matched.length / req.length) * 100);
  return { matched, missing, extra, score };
}
