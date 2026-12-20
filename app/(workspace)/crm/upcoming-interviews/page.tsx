import { requireRole } from "@/lib/access";

type Candidate = { id: string; full_name: string | null; email: string };
type Interview = { id: string; candidate_id: string; title: string; mode: string; scheduled_at: string; status: string; location: string | null };

export default async function UpcomingInterviews() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const nowIso = new Date().toISOString();
  const [{ data: ivs }, { data: cands }] = await Promise.all([
    db.from("interviews").select("id,candidate_id,title,mode,scheduled_at,status,location").gte("scheduled_at", nowIso).order("scheduled_at", { ascending: true }).limit(500),
    db.rpc("staff_list_candidates"),
  ]);
  const rows = (ivs as Interview[]) ?? [];
  const nameOf = new Map(((cands as Candidate[]) ?? []).map((c) => [c.id, c.full_name || c.email]));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Upcoming interviews</h1>
          <p>{rows.length} scheduled across all candidates.</p>
        </div>
      </div>

      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>When</th><th>Candidate</th><th>Title</th><th>Mode</th><th>Status</th></tr></thead>
            <tbody>
              {rows.map((iv) => (
                <tr key={iv.id}>
                  <td>{new Date(iv.scheduled_at).toLocaleString()}</td>
                  <td>{nameOf.get(iv.candidate_id) || iv.candidate_id.slice(0, 8)}</td>
                  <td>{iv.title}{iv.location ? ` · ${iv.location}` : ""}</td>
                  <td><span className="pill">{iv.mode}</span></td>
                  <td><span className={`pill ${iv.status}`}>{iv.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No upcoming interviews.</p>
        )}
      </section>
    </>
  );
}
