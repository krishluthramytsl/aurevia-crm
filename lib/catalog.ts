import "server-only";
import { createClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { fallbackServices, type Service } from "@/lib/site";

export const catalog = unstable_cache(
  async (): Promise<Service[]> => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    // Supabase not wired yet: serve the static catalog so the public site renders.
    if (!url || !key) return [...fallbackServices];
    const db = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await db
      .from("services")
      .select("slug,title,summary,description")
      .eq("published", true)
      .order("title");
    if (error) throw new Error("Could not load the service catalog");
    // Merge DB-managed services over the canonical set (DB wins on slug), so the
    // full catalog shows even before the database is reseeded.
    const bySlug = new Map<string, Service>(
      fallbackServices.map((s) => [s.slug, { ...s }]),
    );
    for (const row of data) bySlug.set(row.slug, row);
    return [...bySlug.values()].sort((a, b) => a.title.localeCompare(b.title));
  },
  ["public-services"],
  { revalidate: 60, tags: ["services"] },
);
