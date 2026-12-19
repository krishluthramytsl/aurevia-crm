import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { saveArticle } from "./actions";

type Article = { id: string; slug: string; title: string; category: string; published: boolean };

export default async function HelpAdmin({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db
    .from("help_articles")
    .select("id,slug,title,category,published")
    .order("category", { ascending: true })
    .limit(500);
  const rows = (data as Article[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Help centre</h1>
          <p>Author help articles. Published ones appear on the public /help page.</p>
        </div>
      </div>
      {status === "saved" && <div className="notice ok" role="status">Article saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not save. Check the slug (lowercase, dashes).</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New / edit article</h2>
        <form className="form" action={saveArticle}>
          <div className="form two">
            <label>Slug<input name="slug" required maxLength={80} placeholder="how-to-apply" /></label>
            <label>Title<input name="title" required maxLength={200} /></label>
            <label>Category<input name="category" maxLength={60} placeholder="general" /></label>
            <label style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginTop: "1.6rem" }}>
              <input type="checkbox" name="published" value="on" /> Published
            </label>
          </div>
          <label>Body<textarea name="body" rows={8} required maxLength={20000} /></label>
          <div><SubmitButton pendingLabel="Saving…">Save article</SubmitButton></div>
        </form>
        <p style={{ fontSize: "0.8rem", color: "var(--ws-muted)" }}>Re-use an existing slug to edit that article.</p>
      </section>

      <section className="panel scroll">
        <h2>Articles</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Title</th><th>Slug</th><th>Category</th><th>Published</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>{a.title}</td>
                  <td>{a.slug}</td>
                  <td>{a.category}</td>
                  <td><span className={`pill ${a.published ? "active" : ""}`}>{a.published ? "live" : "draft"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No articles yet.</p>
        )}
      </section>
    </>
  );
}
