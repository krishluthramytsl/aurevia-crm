import type { MetadataRoute } from "next";

const BASE = "https://aurevia.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/crm", "/portal", "/login", "/signup", "/forgot", "/reset", "/auth", "/api"],
      },
    ],
    sitemap: `${BASE}/sitemap.xml`,
    host: BASE,
  };
}
