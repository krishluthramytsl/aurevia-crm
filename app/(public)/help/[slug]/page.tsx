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
    <main className="wrap" style={{ maxWidth: 760, margin: "0 auto", padding: "6rem 1.25rem 4rem" }}>
      <p><Link href="/help">← Help centre</Link></p>
      <h1>{article.title}</h1>
      <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{article.body}</div>
    </main>
  );
}
