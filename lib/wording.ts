// Job-description wording scanner: flags biased / exclusionary language.
// Pure, deterministic, no external calls. Advisory only.

export type WordingFinding = {
  term: string;
  category: "masculine" | "feminine" | "age" | "exclusionary" | "jargon";
  suggestion: string;
};

type Rule = { pattern: RegExp; category: WordingFinding["category"]; suggestion: string };

// Word-boundary matched, case-insensitive. Keep terms lowercase.
const RULES: { term: string; category: WordingFinding["category"]; suggestion: string }[] = [
  { term: "rockstar", category: "masculine", suggestion: "skilled / high-performing" },
  { term: "ninja", category: "masculine", suggestion: "expert" },
  { term: "guru", category: "masculine", suggestion: "specialist" },
  { term: "superstar", category: "masculine", suggestion: "strong contributor" },
  { term: "aggressive", category: "masculine", suggestion: "proactive / driven" },
  { term: "dominant", category: "masculine", suggestion: "leading" },
  { term: "competitive", category: "masculine", suggestion: "motivated" },
  { term: "he", category: "masculine", suggestion: "they" },
  { term: "him", category: "masculine", suggestion: "them" },
  { term: "his", category: "masculine", suggestion: "their" },
  { term: "manpower", category: "masculine", suggestion: "workforce / staff" },
  { term: "chairman", category: "masculine", suggestion: "chair / chairperson" },
  { term: "salesman", category: "masculine", suggestion: "salesperson" },
  { term: "nurturing", category: "feminine", suggestion: "supportive" },
  { term: "she", category: "feminine", suggestion: "they" },
  { term: "her", category: "feminine", suggestion: "their" },
  { term: "young", category: "age", suggestion: "remove age signal" },
  { term: "energetic", category: "age", suggestion: "motivated" },
  { term: "recent graduate", category: "age", suggestion: "early-career (state level, not age)" },
  { term: "digital native", category: "age", suggestion: "comfortable with digital tools" },
  { term: "mature", category: "age", suggestion: "experienced" },
  { term: "fresh", category: "age", suggestion: "early-career" },
  { term: "native speaker", category: "exclusionary", suggestion: "fluent in" },
  { term: "able-bodied", category: "exclusionary", suggestion: "remove; state actual task" },
  { term: "clean-shaven", category: "exclusionary", suggestion: "remove" },
  { term: "cultural fit", category: "exclusionary", suggestion: "values alignment" },
  { term: "rock star", category: "masculine", suggestion: "skilled / high-performing" },
];

const COMPILED: Rule[] = RULES.map((r) => ({
  pattern: new RegExp(`\\b${r.term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"),
  category: r.category,
  suggestion: r.suggestion,
}));

// Returns one finding per distinct flagged term found in the text.
export function scanWording(text: string): WordingFinding[] {
  const out: WordingFinding[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < RULES.length; i++) {
    if (COMPILED[i].pattern.test(text || "")) {
      const term = RULES[i].term;
      if (seen.has(term)) continue;
      seen.add(term);
      out.push({ term, category: COMPILED[i].category, suggestion: COMPILED[i].suggestion });
    }
  }
  return out;
}
