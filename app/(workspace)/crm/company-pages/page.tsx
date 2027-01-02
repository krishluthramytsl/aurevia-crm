import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { upsertCompanyPage, addCompanyReview, setReviewStatus } from "./actions";
import { setReviewResponse } from "../_actions/reviews";

type Client = { id: string; name: string };
type CompanyPage = {
  id: string;
  client_id: string;
  about: string | null;
  culture: string | null;
  benefits: string | null;
  website: string | null;
  published: boolean;
};
type Review = {
  id: string;
  client_id: string;
  author_name: string;
  rating: number;
  title: string | null;
  body: string | null;
  status: string;
  created_at: string;
  response: string | null;
  verified: boolean;
};

export default async function CompanyPages({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; client?: string }>;
}) {
  const [{ db }, { status, client }] = await Promise.all([
    requireRole(["super_admin", "admin"]),
    searchParams,
  ]);

  const { data: clientRows, error } = await db
    .from("clients")
    .select("id,name")
    .order("name");
  if (error) throw new Error("Could not load clients");
  const clients = (clientRows as Client[]) ?? [];

  const selectedId = client && clients.some((c) => c.id === client) ? client : "";
  const selected = clients.find((c) => c.id === selectedId);

  let page: CompanyPage | null = null;
  let reviews: Review[] = [];
  if (selectedId) {
    const [{ data: pageRow, error: pageError }, { data: reviewRows, error: reviewError }] = await Promise.all([
      db
        .from("company_pages")
        .select("id,client_id,about,culture,benefits,website,published")
        .eq("client_id", selectedId)
        .maybeSingle(),
      db
        .from("company_reviews")
        .select("id,client_id,author_name,rating,title,body,status,created_at,response,verified")
        .eq("client_id", selectedId)
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    if (pageError || reviewError) return <p role="alert" className="notice err">Company pages are unavailable. Check the company page migration and database access.</p>;
    page = (pageRow as CompanyPage | null) ?? null;
    reviews = (reviewRows as Review[]) ?? [];
  }

  const pendingCount = reviews.filter((r) => r.status === "pending").length;
  const publishedCount = reviews.filter((r) => r.status === "published").length;

  return (
    <>
      <div className="ws-head">
        <h1>Company Pages</h1>
        <Link href="/companies">Browse company directory</Link>
        <p>Build a public-facing profile for each client company and moderate the reviews shown on it. Pick a company to edit its page and manage its reviews.</p>
      </div>
      {status === "saved" && <div className="notice ok" role="status">Company page saved.</div>}
      {status === "reviewed" && <div className="notice ok" role="status">Review added as pending. Publish it when ready.</div>}
      {status === "moderated" && <div className="notice ok" role="status">Review status updated.</div>}
      {status === "responded" && <div className="notice ok" role="status">Company response saved.</div>}
      {status === "error" && <div className="notice err" role="alert">Something was rejected. Check the fields.</div>}

      <div className="panel">
        <h2 style={{ marginTop: 0 }}>Choose a company</h2>
        {clients.length ? (
          <form className="form" method="get">
            <label>
              Company
              <select name="client" defaultValue={selectedId} required>
                <option value="" disabled>Select a company…</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <div><SubmitButton pendingLabel="Loading…">Open company</SubmitButton></div>
          </form>
        ) : (
          <p>No client companies yet. Add a client first.</p>
        )}
      </div>

      {selected && (
        <>
          <div className="metric-grid">
            <div className="metric"><strong>{page ? (page.published ? "Published" : "Draft") : "None"}</strong><span>Page status</span></div>
            <div className="metric"><strong>{reviews.length}</strong><span>Reviews</span></div>
            <div className="metric"><strong>{pendingCount}</strong><span>Pending</span></div>
            <div className="metric"><strong>{publishedCount}</strong><span>Published</span></div>
          </div>

          <div className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
              <h2 style={{ margin: 0 }}>{selected.name} — company page</h2>
              {page?.published && <Link href={"/companies/"+page.id}>View public profile</Link>}
              <span className={`pill ${page?.published ? "published" : "draft"}`}>{page?.published ? "Published" : "Draft"}</span>
            </div>
            <form className="form" action={upsertCompanyPage} style={{ marginTop: "1rem" }}>
              <input type="hidden" name="client_id" value={selected.id} />
              <label>About<textarea name="about" rows={4} maxLength={5000} defaultValue={page?.about ?? ""} placeholder="What the company does…" /></label>
              <label>Culture<textarea name="culture" rows={3} maxLength={5000} defaultValue={page?.culture ?? ""} placeholder="Ways of working, values…" /></label>
              <label>Benefits<textarea name="benefits" rows={3} maxLength={5000} defaultValue={page?.benefits ?? ""} placeholder="Perks and benefits…" /></label>
              <label>Website<input name="website" type="url" pattern="https?://.+" maxLength={500} defaultValue={page?.website ?? ""} placeholder="https://…" /></label>
              <label style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "0.6rem" }}>
                <input style={{ width: "auto" }} type="checkbox" name="published" defaultChecked={page?.published ?? false} /> Published
              </label>
              <div><SubmitButton pendingLabel="Saving…">Save company page</SubmitButton></div>
            </form>
          </div>

          <div className="panel">
            <h2 style={{ marginTop: 0 }}>Add a review</h2>
            <form className="form" action={addCompanyReview}>
              <input type="hidden" name="client_id" value={selected.id} />
              <div className="form two">
                <label>Author<input name="author_name" required maxLength={200} placeholder="Reviewer name" /></label>
                <label>
                  Rating
                  <select name="rating" required defaultValue="5">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} ★</option>
                    ))}
                  </select>
                </label>
              </div>
              <label>Title<input name="title" maxLength={200} placeholder="Great place to work" /></label>
              <label>Body<textarea name="body" rows={3} maxLength={5000} placeholder="What the reviewer said…" /></label>
              <div><SubmitButton pendingLabel="Adding…">Add review</SubmitButton></div>
            </form>
          </div>

          <div className="panel scroll">
            <h2>Reviews</h2>
            {reviews.length ? (
              reviews.map((r) => (
                <section key={r.id} style={{ borderTop: "1px solid var(--border, #e5e7eb)", paddingTop: "0.8rem", marginTop: "0.8rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                    <h3 style={{ margin: 0 }}>{r.title || `${r.rating} ★ review`}</h3>
                    <span style={{ display: "flex", gap: "0.4rem" }}>
                      {r.verified && <span className="pill qualified">✓ Verified employee</span>}
                      <span className={`pill ${r.status}`}>{r.status}</span>
                    </span>
                  </div>
                  <div style={{ marginTop: "0.4rem", display: "grid", gap: "0.2rem" }}>
                    <span><strong>Author:</strong> {r.author_name}</span>
                    <span><strong>Rating:</strong> {r.rating} ★</span>
                    {r.body && <span>{r.body}</span>}
                  </div>
                  <div style={{ marginTop: "0.6rem", display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                    {["published", "rejected", "pending"].filter((s) => s !== r.status).map((s) => (
                      <form action={setReviewStatus} key={s} style={{ display: "inline" }}>
                        <input type="hidden" name="id" value={r.id} />
                        <input type="hidden" name="client_id" value={selected.id} />
                        <input type="hidden" name="status" value={s} />
                        <SubmitButton className="ghost" pendingLabel="…">{s === "published" ? "Publish" : s === "rejected" ? "Reject" : "Reset to pending"}</SubmitButton>
                      </form>
                    ))}
                  </div>
                  <form action={setReviewResponse} className="form" style={{ marginTop: "0.6rem" }}>
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="client_id" value={selected.id} />
                    <label>Company response (shown publicly)
                      <textarea name="response" rows={2} maxLength={2000} defaultValue={r.response ?? ""} placeholder="Reply on behalf of the company…" />
                    </label>
                    <div><SubmitButton className="ghost" pendingLabel="Saving…">{r.response ? "Update response" : "Add response"}</SubmitButton></div>
                  </form>
                </section>
              ))
            ) : (
              <p>No reviews yet. Add one above.</p>
            )}
          </div>
        </>
      )}
    </>
  );
}
