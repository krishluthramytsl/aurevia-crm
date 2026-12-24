// PII redaction for logs, blind review and data minimisation (DPDP Act, 2023).
// Pure, deterministic, no external calls. Masks emails, Indian phone numbers,
// PAN, Aadhaar and GSTIN in free text. Conservative: only masks clear matches,
// keeps enough to stay debuggable (domain, last 4), never invents replacements.

// Email -> first char + *** + @domain.
const EMAIL_RE = /\b([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*(@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g;

// Indian mobile: optional +91/0, then 10 digits starting 6-9, optionally split
// once by a space/hyphen (e.g. "98765 43210"). Keep last 4.
const PHONE_RE = /(?:\+?91[-\s]?|0[-\s]?)?\b([6-9]\d{4})[-\s]?(\d{5})\b/g;

const PAN_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/g;
const AADHAAR_RE = /\b[2-9]\d{3}\s?\d{4}\s?\d{4}\b/g;
const GSTIN_RE = /\b[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][0-9A-Z]Z[0-9A-Z]\b/g;

export function redactEmail(text: string): string {
  return text.replace(EMAIL_RE, (_m, first, domain) => `${first}***${domain}`);
}

export function redactPhone(text: string): string {
  // g1 = first 5 digits, g2 = last 5 digits; keep the final 4.
  return text.replace(PHONE_RE, (_m, _g1, g2) => `******${g2.slice(1)}`);
}

// Redact every supported PII type in one pass. Order matters: GSTIN before PAN
// (PAN is a substring of GSTIN), Aadhaar before phone (12 vs 10 digits).
export function redactPii(input: string | null | undefined): string {
  let t = input ?? "";
  t = t.replace(GSTIN_RE, "[GSTIN]");
  t = redactEmail(t);
  t = t.replace(AADHAAR_RE, "[AADHAAR]");
  t = redactPhone(t);
  t = t.replace(PAN_RE, "[PAN]");
  return t;
}

// Does the text appear to contain any PII? Useful as a pre-publish guard.
export function containsPii(input: string | null | undefined): boolean {
  const t = input ?? "";
  for (const re of [EMAIL_RE, PHONE_RE, PAN_RE, AADHAAR_RE, GSTIN_RE]) {
    re.lastIndex = 0;
    if (re.test(t)) return true;
  }
  return false;
}
