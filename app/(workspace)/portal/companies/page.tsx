import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { toggleCompanyFollow } from "./actions";

type Company = { id: string; name: string; about: string | null; website: string | null; followers: number; following: boolean };
type Update = { id: string; company_id: string; body: string; created_at: string };

export default async function Companies() {
  const { db } = await requireRole(["user", "admin", "super_admin"]);
  const { data: cData } = await db.rpc("list_companies");
  const companies = (cData as Company[]) ?? [];
  const ids = companies.map((c) => c.id);
  let updates: Update[] = [];
  if (ids.length) {
    const { data: uData } = await db
      .from("company_updates")
      .select("id,company_id,body,created_at")
      .in("company_id", ids)
      .order("created_at", { ascending: false })
      .limit(500);
    updates = (uData as Update[]) ?? [];
  }
  const updatesByCompany = new Map<string, Update[]>();
  for (const u of updates) (updatesByCompany.get(u.company_id) ?? updatesByCompany.set(u.company_id, []).get(u.company_id)!).push(u);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Companies</h1>
          <p>Follow companies to see their updates in your notifications.</p>
        </div>
      </div>

      {companies.length ? companies.map((c) => (
        <section className="panel" key={c.id}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
            <div>
              <strong>{c.name}</strong>
              <span style={{ fontSize: "0.8rem", color: "var(--ws-muted)", marginLeft: "0.5rem" }}>{c.followers} follower(s)</span>
            </div>
            <form action={toggleCompanyFollow}>
              <input type="hidden" name="company_id" value={c.id} />
              <SubmitButton pendingLabel="…">{c.following ? "Following" : "Follow"}</SubmitButton>
            </form>
          </div>
          {c.about && <p style={{ fontSize: "0.9rem" }}>{c.about}</p>}
          {c.website && <p style={{ fontSize: "0.85rem" }}><a href={c.website} target="_blank" rel="noopener noreferrer">{c.website}</a></p>}
          {(updatesByCompany.get(c.id) ?? []).slice(0, 5).map((u) => (
            <p key={u.id} style={{ fontSize: "0.85rem", borderLeft: "2px solid var(--ws-border,#e5e5e5)", paddingLeft: "0.6rem", margin: "0.4rem 0", whiteSpace: "pre-wrap" }}>
              {u.body}
              <span style={{ display: "block", color: "var(--ws-muted)", fontSize: "0.75rem" }}>{new Date(u.created_at).toLocaleDateString()}</span>
            </p>
          ))}
        </section>
      )) : <section className="panel"><p>No company pages yet.</p></section>}
    </>
  );
}
