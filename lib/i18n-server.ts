import { cookies } from "next/headers";
import { resolveLocale, LOCALE_COOKIE, type Locale } from "@/lib/i18n";

// Read the active locale from the request cookie (server components / actions).
export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return resolveLocale(store.get(LOCALE_COOKIE)?.value);
}
