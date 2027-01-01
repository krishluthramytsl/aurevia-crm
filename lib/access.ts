import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { database } from "@/lib/supabase";
export type Role = "super_admin" | "admin" | "user" | "employer";
export type Profile = { id: string; role: Role; active: boolean; full_name: string | null };

// Loads the session's auth claims + profile exactly once per request.
// React cache() dedupes across the workspace layout and the page it renders,
// so a CRM navigation makes one auth.getClaims() + one profiles query, not two.
const loadSession = cache(async () => {
  const db = await database();
  const { data: claims } = await db.auth.getClaims();
  const sub = claims?.claims.sub;
  if (!sub) return { db, profile: null as Profile | null };
  const { data: profile } = await db
    .from("profiles")
    .select("id,role,active,full_name")
    .eq("id", sub)
    .maybeSingle<Profile>();
  return { db, profile: profile ?? null };
});

export async function requireRole(roles: Role[]) {
  const { db, profile } = await loadSession();
  if (!profile) redirect("/login");
  if (!profile.active || !roles.includes(profile.role)) redirect("/login?status=access");
  return { db, profile };
}

// Session profile without redirecting — for public pages that adapt to auth.
// Returns null when signed out or inactive.
export async function optionalProfile(): Promise<Profile | null> {
  const { profile } = await loadSession();
  return profile && profile.active ? profile : null;
}

// Session profile for layouts (any active role). Redirects to /login otherwise.
export async function currentProfile() {
  const { db, profile } = await loadSession();
  if (!profile) redirect("/login");
  if (!profile.active) redirect("/login?status=access");
  return { db, profile };
}
