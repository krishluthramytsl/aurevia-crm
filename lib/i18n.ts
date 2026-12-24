// Minimal i18n scaffold: English + Hindi dictionaries and a type-safe lookup.
// Pure, no framework. Server code reads the locale from a cookie (lib reads the
// raw value); pages call t(locale, key). Extend DICT with more keys/locales.

export const LOCALES = ["en", "hi"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export function isLocale(v: string | null | undefined): v is Locale {
  return (LOCALES as readonly string[]).includes(v ?? "");
}

export function resolveLocale(v: string | null | undefined): Locale {
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

// Keys shared by the candidate-facing UI. English is the source of truth; every
// key must exist in every locale (enforced by the TranslationMap type).
const EN = {
  "nav.jobs": "Jobs",
  "nav.companies": "Companies",
  "nav.login": "Sign in",
  "nav.signup": "Sign up",
  "jobs.title": "Open positions",
  "jobs.search": "Search",
  "jobs.clear": "Clear",
  "jobs.apply": "Apply for this position",
  "jobs.applied": "Track application",
  "jobs.none": "No published openings right now.",
  "charter.title": "You never pay to get hired",
  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.loading": "Loading…",
} as const;

export type TranslationKey = keyof typeof EN;
type TranslationMap = Record<TranslationKey, string>;

const HI: TranslationMap = {
  "nav.jobs": "नौकरियाँ",
  "nav.companies": "कंपनियाँ",
  "nav.login": "साइन इन करें",
  "nav.signup": "साइन अप करें",
  "jobs.title": "उपलब्ध पद",
  "jobs.search": "खोजें",
  "jobs.clear": "साफ़ करें",
  "jobs.apply": "इस पद के लिए आवेदन करें",
  "jobs.applied": "आवेदन ट्रैक करें",
  "jobs.none": "अभी कोई प्रकाशित रिक्ति नहीं है।",
  "charter.title": "नौकरी पाने के लिए आप कभी भुगतान नहीं करते",
  "common.save": "सहेजें",
  "common.cancel": "रद्द करें",
  "common.loading": "लोड हो रहा है…",
};

const DICT: Record<Locale, TranslationMap> = { en: EN, hi: HI };

// Translate a key for a locale, falling back to English then the key itself.
export function t(locale: Locale | string | null | undefined, key: TranslationKey): string {
  const loc = resolveLocale(typeof locale === "string" ? locale : locale ?? undefined);
  return DICT[loc][key] ?? DICT.en[key] ?? key;
}

// Bind a locale once, then translate many keys.
export function translator(locale: Locale | string | null | undefined) {
  const loc = resolveLocale(typeof locale === "string" ? locale : undefined);
  return (key: TranslationKey) => t(loc, key);
}

export const LOCALE_LABEL: Record<Locale, string> = { en: "English", hi: "हिन्दी" };
export const LOCALE_COOKIE = "locale";
