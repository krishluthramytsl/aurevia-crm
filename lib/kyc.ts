// India KYC identifier format + checksum validators.
// Format/checksum only — these prove a value is well-formed, NOT that it is real
// or belongs to anyone. No external calls; no raw Aadhaar is stored by callers.

// PAN: 5 letters, 4 digits, 1 letter. 4th char = holder type, 5th = name initial.
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

export function isValidPan(value: string | null | undefined): boolean {
  const s = (value ?? "").trim().toUpperCase();
  return PAN_RE.test(s);
}

// GSTIN: 15 chars = 2-digit state code + 10-char PAN + entity digit + 'Z' + checksum.
const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/;
const GST_CODE = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"; // base-36 alphabet

function gstinChecksum(first14: string): string {
  // Official algorithm: factor alternates 1,2 from left; sum of (code*factor)
  // reduced to quotient+remainder; final = (36 - total % 36) % 36.
  let total = 0;
  for (let i = 0; i < first14.length; i++) {
    const code = GST_CODE.indexOf(first14[i]);
    const factor = i % 2 === 0 ? 1 : 2;
    const prod = code * factor;
    total += Math.floor(prod / 36) + (prod % 36);
  }
  return GST_CODE[(36 - (total % 36)) % 36];
}

export function isValidGstin(value: string | null | undefined): boolean {
  const s = (value ?? "").trim().toUpperCase();
  if (!GSTIN_RE.test(s)) return false;
  const state = parseInt(s.slice(0, 2), 10);
  if (state < 1 || state > 38) return false; // valid state/UT codes
  return gstinChecksum(s.slice(0, 14)) === s[14];
}

// The PAN embedded in a GSTIN (chars 3-12) must itself be a valid PAN.
export function panFromGstin(value: string | null | undefined): string | null {
  const s = (value ?? "").trim().toUpperCase();
  if (!isValidGstin(s)) return null;
  const pan = s.slice(2, 12);
  return isValidPan(pan) ? pan : null;
}

// Aadhaar: 12 digits, last digit = Verhoeff checksum. Never store raw — mask to last 4.
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];

export function isValidAadhaar(value: string | null | undefined): boolean {
  const s = (value ?? "").replace(/\s/g, "");
  if (!/^[0-9]{12}$/.test(s)) return false;
  if (s[0] === "0" || s[0] === "1") return false; // Aadhaar never starts 0 or 1
  let c = 0;
  const digits = s.split("").reverse().map(Number);
  for (let i = 0; i < digits.length; i++) {
    c = D[c][P[i % 8][digits[i]]];
  }
  return c === 0;
}

// Show only the last 4 digits; everything else becomes 'X'. Safe to store/display.
export function maskAadhaar(value: string | null | undefined): string {
  const s = (value ?? "").replace(/\s/g, "");
  if (!/^[0-9]{12}$/.test(s)) return "";
  return "XXXX XXXX " + s.slice(8);
}

// CIN: 21 chars = listing + 5-digit industry + 2-letter state + 4-digit year
// + 3-letter ownership + 6-digit registration number.
const CIN_RE = /^[LUu][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;

export function isValidCin(value: string | null | undefined): boolean {
  const s = (value ?? "").trim().toUpperCase();
  if (!CIN_RE.test(s)) return false;
  const year = parseInt(s.slice(8, 12), 10);
  const now = new Date().getUTCFullYear();
  return year >= 1850 && year <= now; // incorporation year must be sane
}
