// Heuristic profile-trust score. Deterministic, no external calls, no protected
// characteristics. Higher score = more complete/plausible; flags explain deductions.

export type TrustInput = {
  name?: string | null;
  email?: string | null;
  contact?: string | null;
  domain?: string | null;
};

export type TrustResult = { score: number; flags: string[] };

// Common disposable / throwaway email providers.
const DISPOSABLE = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "temp-mail.org",
  "throwaway.email",
  "yopmail.com",
  "trashmail.com",
  "getnada.com",
  "sharklasers.com",
  "dispostable.com",
  "fakeinbox.com",
]);

function emailDomain(email: string): string {
  const at = email.lastIndexOf("@");
  return at === -1 ? "" : email.slice(at + 1).trim().toLowerCase();
}

// Bot defence: reject throwaway inboxes at signup.
export function isDisposableEmail(email: string): boolean {
  return DISPOSABLE.has(emailDomain((email ?? "").trim()));
}

function digits(s: string): string {
  return s.replace(/\D/g, "");
}

export function scoreProfile(input: TrustInput): TrustResult {
  const flags: string[] = [];
  let score = 100;

  const name = (input.name ?? "").trim();
  const email = (input.email ?? "").trim();
  const contact = (input.contact ?? "").trim();
  const domain = (input.domain ?? "").trim();

  // Email checks
  if (!email) {
    flags.push("No email");
    score -= 25;
  } else if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    flags.push("Email malformed");
    score -= 25;
  } else if (DISPOSABLE.has(emailDomain(email))) {
    flags.push("Disposable email domain");
    score -= 30;
  }

  // Name checks
  if (!name) {
    flags.push("No name");
    score -= 20;
  } else if (name.replace(/\s/g, "").length < 3) {
    flags.push("Name too short");
    score -= 15;
  } else if (/^\d+$/.test(name.replace(/\s/g, ""))) {
    flags.push("Name is all digits");
    score -= 20;
  }

  // Phone checks (India: 10 significant digits)
  if (!contact) {
    flags.push("No phone");
    score -= 15;
  } else {
    const d = digits(contact);
    if (d.length < 10) {
      flags.push("Phone too short");
      score -= 15;
    } else if (/^(\d)\1{9}$/.test(d.slice(-10))) {
      flags.push("Phone is a repeated digit");
      score -= 20;
    }
  }

  // Domain (specialisation) presence
  if (!domain) {
    flags.push("No domain / specialisation");
    score -= 10;
  }

  if (score < 0) score = 0;
  if (score > 100) score = 100;
  return { score, flags };
}

// Below this, a profile is worth a manual trust review.
export const TRUST_REVIEW_THRESHOLD = 60;
