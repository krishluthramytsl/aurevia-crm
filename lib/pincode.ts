// India PIN code validation + first-digit postal zone/region mapping. Pure,
// deterministic, no external calls. A PIN is 6 digits; the first digit is the
// postal zone, the first two the sub-zone/circle. This maps only the zone — it
// does NOT resolve the exact city/state (that needs a postal dataset/API).

const PIN_RE = /^[1-9][0-9]{5}$/;

export function isValidPincode(value: string | null | undefined): boolean {
  return PIN_RE.test((value ?? "").replace(/\s/g, ""));
}

// First digit -> postal zone (India Post regional scheme).
export type PostalZone =
  | "Northern"
  | "Northern (Delhi/Haryana/Punjab/HP/J&K)"
  | "Western"
  | "Southern"
  | "Eastern"
  | "Army Postal"
  | "unknown";

const ZONE_BY_FIRST: Record<string, PostalZone> = {
  "1": "Northern (Delhi/Haryana/Punjab/HP/J&K)",
  "2": "Northern",
  "3": "Western",
  "4": "Western",
  "5": "Southern",
  "6": "Southern",
  "7": "Eastern",
  "8": "Eastern",
  "9": "Army Postal",
};

export function postalZone(value: string | null | undefined): PostalZone {
  const s = (value ?? "").replace(/\s/g, "");
  if (!isValidPincode(s)) return "unknown";
  return ZONE_BY_FIRST[s[0]] ?? "unknown";
}

// First two digits -> state/circle (indicative; a few circles span states).
const CIRCLE_BY_PREFIX: Record<string, string> = {
  "11": "Delhi",
  "12": "Haryana", "13": "Haryana",
  "14": "Punjab", "15": "Punjab", "16": "Punjab",
  "17": "Himachal Pradesh",
  "18": "Jammu & Kashmir", "19": "Jammu & Kashmir",
  "20": "Uttar Pradesh", "21": "Uttar Pradesh", "22": "Uttar Pradesh", "23": "Uttar Pradesh",
  "24": "Uttar Pradesh", "25": "Uttar Pradesh", "26": "Uttar Pradesh", "27": "Uttar Pradesh", "28": "Uttar Pradesh",
  "30": "Rajasthan", "31": "Rajasthan", "32": "Rajasthan", "33": "Rajasthan",
  "34": "Rajasthan",
  "36": "Gujarat", "37": "Gujarat", "38": "Gujarat", "39": "Gujarat",
  "40": "Maharashtra", "41": "Maharashtra", "42": "Maharashtra", "43": "Maharashtra", "44": "Maharashtra",
  "45": "Madhya Pradesh", "46": "Madhya Pradesh", "47": "Madhya Pradesh", "48": "Madhya Pradesh",
  "49": "Chhattisgarh",
  "50": "Telangana", "51": "Andhra Pradesh", "52": "Andhra Pradesh", "53": "Andhra Pradesh",
  "56": "Karnataka", "57": "Karnataka", "58": "Karnataka", "59": "Karnataka",
  "60": "Tamil Nadu", "61": "Tamil Nadu", "62": "Tamil Nadu", "63": "Tamil Nadu", "64": "Tamil Nadu",
  "67": "Kerala", "68": "Kerala", "69": "Kerala",
  "70": "West Bengal", "71": "West Bengal", "72": "West Bengal", "73": "West Bengal", "74": "West Bengal",
  "75": "Odisha", "76": "Odisha", "77": "Odisha",
  "78": "Assam", "79": "North Eastern",
  "80": "Bihar", "81": "Bihar", "82": "Bihar", "83": "Bihar", "84": "Bihar", "85": "Bihar",
};

export function postalCircle(value: string | null | undefined): string | null {
  const s = (value ?? "").replace(/\s/g, "");
  if (!isValidPincode(s)) return null;
  return CIRCLE_BY_PREFIX[s.slice(0, 2)] ?? null;
}
