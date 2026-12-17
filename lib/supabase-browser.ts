"use client";
import { createBrowserClient } from "@supabase/ssr";

// Browser Supabase client sharing the SSR cookie session. Used for direct
// Storage uploads from the candidate portal (RLS scopes the bucket per user).
export function browserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  return createBrowserClient(url, key);
}
