// Classify an Indian job location into a tier for relocation / WFH filtering.
// Deterministic, substring match, case-insensitive. No external calls.

export type CityTier = "remote" | "metro" | "tier1" | "tier2" | "other";

const REMOTE = ["remote", "wfh", "work from home", "anywhere"];

// Tier-1 metros (RBI/common classification).
const METRO = [
  "mumbai", "delhi", "new delhi", "bengaluru", "bangalore", "hyderabad",
  "chennai", "kolkata", "pune", "ahmedabad", "gurgaon", "gurugram", "noida",
];

// Large non-metro cities (indicative Tier-1).
const TIER1 = [
  "jaipur", "lucknow", "surat", "nagpur", "indore", "chandigarh", "kochi",
  "coimbatore", "visakhapatnam", "vizag", "bhopal", "vadodara", "nashik",
  "thiruvananthapuram", "trivandrum", "bhubaneswar", "mysuru", "mysore", "mangalore",
];

export function cityTier(location: string | null | undefined): CityTier {
  const s = (location ?? "").toLowerCase();
  if (!s.trim()) return "other";
  if (REMOTE.some((r) => s.includes(r))) return "remote";
  if (METRO.some((m) => s.includes(m))) return "metro";
  if (TIER1.some((t) => s.includes(t))) return "tier1";
  // A recognisable "city, state" string we can't place is Tier-2; a bare blank is other.
  return "tier2";
}

export const TIER_LABEL: Record<CityTier, string> = {
  remote: "Remote / WFH",
  metro: "Metro",
  tier1: "Tier 1",
  tier2: "Tier 2 / other city",
  other: "Unspecified",
};
