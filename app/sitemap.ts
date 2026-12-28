import type { MetadataRoute } from "next";
import { catalog } from "@/lib/catalog";

const BASE = "https://aurevia.com";

const STATIC_PATHS = [
  "",
  "/services",
  "/employers",
  "/for-agencies",
  "/about",
  "/approach",
  "/how-it-works",
  "/faq",
  "/pricing",
  "/contact",
  "/jobs",
  "/quick-apply",
  "/companies",
  "/help",
  "/candidate-charter",
  "/privacy",
  "/terms",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const base: MetadataRoute.Sitemap = STATIC_PATHS.map((p) => ({
    url: BASE + p,
    lastModified: now,
    changeFrequency: p === "/jobs" ? "daily" : "weekly",
    priority: p === "" ? 1 : p === "/jobs" ? 0.9 : 0.7,
  }));

  let services: MetadataRoute.Sitemap = [];
  try {
    const rows = await catalog();
    services = rows.map((s) => ({
      url: `${BASE}/services/${s.slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    }));
  } catch {
    services = [];
  }

  return [...base, ...services];
}
