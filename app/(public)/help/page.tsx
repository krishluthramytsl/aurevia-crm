import Link from "next/link";
import { database } from "@/lib/supabase";
import { Kinetic, Spotlight } from "@/components/fx";
import { Reveal } from "@/components/motion";
import { Arrow } from "@/components/icons";

export const metadata = { title: "Help centre" };

type Article = { slug: string; title: string; category: string };

export default async function Help() {
  const db = await database();
  const { data } = await db
    .from("help_articles")
    .select("slug,title,category")
    .eq("published", true)
    .order("category", { ascending: true })
    .limit(500);
  const rows = (data as Article[]) ?? [];

  const byCat = new Map<string, Article[]>();
  for (const a of rows) {
    if (!byCat.has(a.category)) byCat.set(a.category, []);
    byCat.get(a.category)!.push(a);
  }

  return (
    <main>
      <section className="hero-mesh hero-outline" style={{ minHeight: "clamp(380px, 50vh, 480px)", textAlign: "center" }}>
        <span className="mesh" aria-hidden />
        <span className="ho-word" aria-hidden>HELP</span>
        <div className="wrap">
          <div className="hero-inner" style={{ maxWidth: "none", margin: "0 auto", position: "relative" }}>
            <Reveal>
              <p className="hero-eyebrow" style={{ justifyContent: "center" }}>Help centre</p>
            </Reveal>
            <Kinetic as="h1" text="Answers, by topic" />
          </div>
        </div>
      </section>

      <Spotlight><section className="wrap section">
        {rows.length ? (
          [...byCat.entries()].map(([cat, items], i) => (
            <div key={cat} style={{ marginBottom: "2.6rem" }}>
              <Reveal>
                <p className="eyebrow" style={{ textTransform: "capitalize" }}>{cat}</p>
              </Reveal>
              <div className="line-list" style={{ marginTop: "0.6rem" }}>
                {items.map((a, j) => (
                  <Reveal key={a.slug} delay={(i + j) * 0.04}>
                    <Link className="line-row" href={`/help/${a.slug}`} data-cursor style={{ textDecoration: "none" }}>
                      <span className="lr-n">↳</span>
                      <div className="lr-h" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
                        {a.title}
                        <Arrow />
                      </div>
                    </Link>
                  </Reveal>
                ))}
              </div>
            </div>
          ))
        ) : (
          <p>No help articles yet.</p>
        )}
      </section></Spotlight>
    </main>
  );
}
