import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { createCompany, postUpdate } from "./actions";

type Company = { id: string; name: string; about: string | null; website: string | null; followers: number };

export default async function CompanyPages({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data } = await db.rpc("list_companies");
  const companies = (data as Company[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Company pages</h1>
          <p>Create branded company pages and post updates to followers.</p>
        </div>
      </div>
      {status === "created" && <div className="notice ok" role="status">Company page created.</div>}
      {status === "posted" && <div className="notice ok" role="status">Update posted to followers.</div>}
      {status === "error" && <div className="notice err" role="alert">Something went wrong.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>New company page</h2>
        <form className="form" action={createCompany}>
          <label>Name<input name="name" required maxLength={160} /></label>
          <label>About<textarea name="about" rows={2} maxLength={4000} /></label>
          <label>Website<input name="website" type="url" maxLength={300} placeholder="https://…" /></label>
          <div><SubmitButton pendingLabel="Creating…">Create page</SubmitButton></div>
        </form>
      </section>

      <section className="panel scroll">
        <h2>Pages ({companies.length})</h2>
        {companies.length ? companies.map((c) => (
          <div key={c.id} style={{ borderBottom: "1px solid var(--ws-border,#e5e5e5)", padding: "0.5rem 0" }}>
            <strong>{c.name}</strong>
            <span style={{ fontSize: "0.8rem", color: "var(--ws-muted)", marginLeft: "0.5rem" }}>{c.followers} follower(s)</span>
            <form className="form inline" action={postUpdate} style={{ display: "flex", gap: "0.4rem", marginTop: "0.3rem" }}>
              <input type="hidden" name="company_id" value={c.id} />
              <input name="body" maxLength={4000} required placeholder="Post an update…" style={{ flex: 1 }} />
              <SubmitButton pendingLabel="…">Post</SubmitButton>
            </form>
          </div>
        )) : <p>No pages yet.</p>}
      </section>
    </>
  );
}
