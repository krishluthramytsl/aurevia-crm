import Link from "next/link";
import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { scoreMatch } from "@/lib/match";
import { createJoining, setJoining } from "./actions";

type Candidate = { id: string; full_name: string | null; email: string };
type Offer = { id: string; candidate_id: string; title: string };
type Joining = {
  id: string;
  candidate_id: string;
  title: string | null;
  join_date: string | null;
  status: string;
};

const NEXT: Record<string, string[]> = {
  pending: ["confirmed", "backed_out"],
  confirmed: ["joined", "no_show", "backed_out"],
  joined: [],
  no_show: ["confirmed"],
  backed_out: [],
};

export default async function Joining({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [{ data: cands }, { data: offers }, { data: rows }] = await Promise.all([
    db.rpc("staff_list_candidates"),
    db.from("offers").select("id,candidate_id,title").eq("status", "accepted").order("created_at", { ascending: false }).limit(200),
    db.from("joinings").select("id,candidate_id,title,join_date,status").order("updated_at", { ascending: false }).limit(300),
  ]);
  const candidates = (cands as Candidate[]) ?? [];
  const nameOf = new Map(candidates.map((c) => [c.id, c.full_name || c.email]));
  const accepted = (offers as Offer[]) ?? [];
  const joinings = (rows as Joining[]) ?? [];
  const tracked = new Set(joinings.map((j) => j.candidate_id));
  const toSetup = accepted.filter((o) => !tracked.has(o.candidate_id));

  // Backup pipeline: for joinings that fell through (no_show / backed_out),
  // suggest replacement candidates matched by role.
  const atRisk = joinings.filter((j) => j.status === "no_show" || j.status === "backed_out");
  type Pool = { id: string; name: string; domain: string | null; visa_status: string | null; timezone: string | null };
  let pool: Pool[] = [];
  if (atRisk.length) {
    const { data } = await db.from("candidates").select("id,name,domain,visa_status,timezone,status").limit(300);
    pool = (data as Pool[]) ?? [];
  }
  const backupsFor = (j: Joining) => pool
    .filter((c) => c.id !== j.candidate_id)
    .map((c) => ({ c, m: scoreMatch({ title: j.title ?? "", description: null, location: null }, { domain: c.domain, visa_status: c.visa_status, location: c.timezone }) }))
    .filter((x) => x.m.score > 0)
    .sort((a, b) => b.m.score - a.m.score)
    .slice(0, 5);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Joining</h1>
          <p>Track candidates from accepted offer to joined.</p>
        </div>
      </div>
      {status === "created" && <div className="notice ok" role="status">Joining record created.</div>}
      {status === "moved" && <div className="notice ok" role="status">Updated.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. Try again.</div>}

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Set up from accepted offers</h2>
        {toSetup.length ? (
          toSetup.map((o) => (
            <form key={o.id} action={createJoining} style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "flex-end", borderBottom: "1px solid var(--ws-border,#eee)", padding: "0.5rem 0" }}>
              <input type="hidden" name="offer" value={o.id} />
              <input type="hidden" name="candidate" value={o.candidate_id} />
              <input type="hidden" name="title" value={o.title} />
              <span style={{ flex: 1, minWidth: 200 }}>{nameOf.get(o.candidate_id) || "—"} — {o.title}</span>
              <label>Join date<input type="date" name="join_date" /></label>
              <SubmitButton pendingLabel="…">Create</SubmitButton>
            </form>
          ))
        ) : (
          <p>No accepted offers awaiting setup.</p>
        )}
      </section>

      <section className="panel scroll">
        <h2>Joining pipeline</h2>
        {joinings.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Role</th><th>Join date</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {joinings.map((j) => (
                <tr key={j.id}>
                  <td>{nameOf.get(j.candidate_id) || "—"}</td>
                  <td>{j.title || "—"}</td>
                  <td>{j.join_date ? new Date(j.join_date).toLocaleDateString() : "—"}</td>
                  <td><span className={`pill ${j.status}`}>{j.status}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap" }}>
                      {(NEXT[j.status] ?? []).map((s) => (
                        <form key={s} action={setJoining}>
                          <input type="hidden" name="id" value={j.id} />
                          <input type="hidden" name="status" value={s} />
                          <SubmitButton className="ghost" pendingLabel="…">{s}</SubmitButton>
                        </form>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No joining records yet.</p>
        )}
      </section>

      {atRisk.length > 0 && (
        <section className="panel">
          <h2>Backup pipeline</h2>
          <p style={{ color: "var(--ws-muted)", marginTop: 0, fontSize: "0.9rem" }}>
            These joinings fell through. Suggested replacement candidates from the CRM, scored by role. Automated at-risk reminders need the scheduler (deferred).
          </p>
          {atRisk.map((j) => {
            const backups = backupsFor(j);
            return (
              <div key={j.id} style={{ borderTop: "1px solid var(--ws-border,#eee)", paddingTop: "0.6rem", marginTop: "0.6rem" }}>
                <strong>{nameOf.get(j.candidate_id) || "—"} — {j.title || "role"}</strong> <span className={`pill ${j.status}`}>{j.status}</span>
                {backups.length ? (
                  <ul>{backups.map(({ c, m }) => (
                    <li key={c.id}>{c.name}{c.domain ? ` · ${c.domain}` : ""} <span className={`pill ${m.score >= 60 ? "completed" : m.score >= 30 ? "qualified" : "contacted"}`}>{m.score}</span>
                      {" "}<Link className="text-link" href={`/crm/talent-pool?candidate=${c.id}`}>Add to pool</Link>
                    </li>
                  ))}</ul>
                ) : <p style={{ fontSize: "0.85rem" }}>No backup matches found in the CRM.</p>}
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
