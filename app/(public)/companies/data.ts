import "server-only";
import { createClient } from "@supabase/supabase-js";
import { config } from "@/lib/supabase";

export function publicDb() {
  const { url, key } = config();
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
}
export function website(value: string | null) {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password ? url : null;
}
export function heading(company: { website: string | null; about: string | null }) {
  const host = website(company.website)?.hostname.replace(/^www\./, "");
  const line = company.about?.trim().split(/[\n.!?]/)[0];
  return host || (line && line.length <= 70 ? line : "Company profile");
}
export function offset(page?: string) {
  const n = Number(page);
  return Number.isSafeInteger(n) && n > 0 && n <= 100000 ? (n - 1) * 12 : 0;
}
