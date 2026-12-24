"use client";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_LABEL, LOCALE_COOKIE, type Locale } from "@/lib/i18n";

// Writes the locale cookie and refreshes so server components re-render in the
// chosen language. One year max-age; Lax so it survives normal navigation.
export function LanguageSwitcher({ current }: { current: Locale }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function pick(loc: string) {
    document.cookie = `${LOCALE_COOKIE}=${loc}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    start(() => router.refresh());
  }

  return (
    <label className="lang-switch" style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center" }}>
      <span className="sr-only">Language</span>
      <select
        aria-label="Language"
        defaultValue={current}
        disabled={pending}
        onChange={(e) => pick(e.target.value)}
      >
        {LOCALES.map((l) => (
          <option key={l} value={l}>
            {LOCALE_LABEL[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
