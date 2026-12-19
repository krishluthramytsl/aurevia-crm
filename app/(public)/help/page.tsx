import Link from "next/link";
import { database } from "@/lib/supabase";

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
    <main className="wrap" style={{ maxWidth: 820, margin: "0 auto", padding: "6rem 1.25rem 4rem" }}>
      <h1>Help centre</h1>
      <p style={{ color: "var(--muted, #666)" }}>Answers to common questions.</p>
      {rows.length ? (
        [...byCat.entries()].map(([cat, items]) => (
          <section key={cat} style={{ marginTop: "2rem" }}>
            <h2 style={{ textTransform: "capitalize" }}>{cat}</h2>
            <ul>
              {items.map((a) => (
                <li key={a.slug}><Link href={`/help/${a.slug}`}>{a.title}</Link></li>
              ))}
            </ul>
          </section>
        ))
      ) : (
        <p>No help articles yet.</p>
      )}
    </main>
  );
}
