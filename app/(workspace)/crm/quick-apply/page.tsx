import { requireRole } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { setQuickStatus } from "./actions";

export const metadata = { title: "Quick apply queue" };

type Row = {
  id: string; name: string; phone: string; role_wanted: string | null;
  city: string | null; skills: string | null; work_auth: string | null;
  status: string; created_at: string;
};

const PILL: Record<string, string> = { new: "new", contacted: "contacted", closed: "completed" };

export default async function QuickApplyQueue({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ db }, q] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const { data, error } = await db
    .from("quick_applications")
    .select("id,name,phone,role_wanted,city,skills,work_auth,status,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  const rows = (data as Row[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Quick apply queue</h1>
          <p>Phone-first, no-CV applicants from the public quick-apply form.</p>
        </div>
      </div>
      {q.status === "updated" && <div className="notice ok" role="status">Status updated.</div>}
      {q.status === "error" && <div className="notice err" role="alert">Could not update.</div>}
      <section className="panel scroll">
        {error ? <p role="alert">Queue unavailable.</p> : !rows.length ? <p>No quick applications yet.</p> : (
          rows.map((r) => (
            <article key={r.id} style={{ borderTop: "1px solid var(--border-strong)", paddingBlock: "1.2rem" }}>
              <p>
                <strong>{r.name}</strong> · <a className="text-link" href={`tel:${r.phone}`}>{r.phone}</a>
                <span className={`pill ${PILL[r.status] || "new"}`} style={{ marginLeft: "0.5rem" }}>{r.status}</span>
              </p>
              <p style={{ opacity: 0.85 }}>
                {[r.role_wanted, r.city, r.work_auth].filter(Boolean).join(" · ") || "—"}
              </p>
              {r.skills && <p style={{ opacity: 0.85 }}>Skills: {r.skills}</p>}
              <form className="form inline" action={setQuickStatus} style={{ marginTop: "0.5rem" }}>
                <input type="hidden" name="id" value={r.id} />
                <select name="status" defaultValue={r.status}>
                  <option value="new">new</option>
                  <option value="contacted">contacted</option>
                  <option value="closed">closed</option>
                </select>
                <Button type="submit" className="ghost">Save</Button>
              </form>
            </article>
          ))
        )}
      </section>
    </>
  );
}
