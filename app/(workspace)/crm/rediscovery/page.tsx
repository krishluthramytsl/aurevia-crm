import { requireRole } from "@/lib/access";

type Candidate = { id: string; name: string; email: string | null; created_at: string };
type Sub = { candidate_id: string; created_at: string };

const DAYS = 90;

export default async function Rediscovery() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: cands }, { data: subs }] = await Promise.all([
    db.from("candidates").select("id,name,email,created_at").limit(100000),
    db.from("submissions").select("candidate_id,created_at").limit(100000),
  ]);
  const candidates = (cands as Candidate[]) ?? [];
  const lastSub = new Map<string, number>();
  for (const s of (subs as Sub[]) ?? []) {
    const t = Date.parse(s.created_at);
    if (!lastSub.has(s.candidate_id) || t > lastSub.get(s.candidate_id)!) lastSub.set(s.candidate_id, t);
  }

  const cutoff = Date.now() - DAYS * 86400000;
  const idle = candidates
    .map((c) => ({ ...c, last: lastSub.get(c.id) ?? null }))
    .filter((c) => c.last == null || c.last < cutoff)
    .sort((a, b) => (a.last ?? 0) - (b.last ?? 0));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Bench rediscovery</h1>
          <p>{idle.length} candidates with no submission in {DAYS} days. Re-engage them.</p>
        </div>
      </div>

      <section className="panel scroll">
        {idle.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Email</th><th>Last submission</th></tr></thead>
            <tbody>
              {idle.slice(0, 500).map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email || "—"}</td>
                  <td>{c.last ? new Date(c.last).toLocaleDateString() : "never submitted"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No idle candidates. Everyone was submitted recently.</p>
        )}
      </section>
    </>
  );
}
