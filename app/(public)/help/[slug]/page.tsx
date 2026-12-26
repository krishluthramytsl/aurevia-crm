import Link from "next/link";
import { notFound } from "next/navigation";
import { database } from "@/lib/supabase";

type Article = { slug: string; title: string; body: string; category: string };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await database();
  const { data } = await db.from("help_articles").select("title").eq("slug", slug).eq("published", true).maybeSingle();
  return { title: (data?.title as string) || "Help" };
}

export default async function HelpArticle({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const db = await database();
  const { data } = await db
    .from("help_articles")
    .select("slug,title,body,category")
    .eq("slug", slug)
    .eq("published", true)
    .maybeSingle();
  const article = data as Article | null;
  if (!article) notFound();

  return (
    <main className="wrap-narrow" style={{ margin: "0 auto", padding: "9rem 1.25rem 5rem" }}>
      <p><Link className="text-link" href="/help">← Help centre</Link></p>
      <h1 style={{ marginTop: "0.6rem" }}>{article.title}</h1>
      <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.75, marginTop: "1.6rem", color: "var(--muted)" }}>{article.body}</div>
    </main>
  );
}
