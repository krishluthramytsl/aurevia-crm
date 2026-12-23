import { requireRole } from "@/lib/access";
import { scoreProfile, TRUST_REVIEW_THRESHOLD } from "@/lib/trust";

type Candidate = { id: string; name: string | null; email: string | null; contact: string | null; domain: string | null };

export default async function TrustReview() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db.from("candidates").select("id,name,email,contact,domain").limit(5000);
  const rows = (data as Candidate[]) ?? [];

  const scored = rows
    .map((c) => ({ c, ...scoreProfile(c) }))
    .sort((a, b) => a.score - b.score);
  const flagged = scored.filter((s) => s.score < TRUST_REVIEW_THRESHOLD);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Trust review</h1>
          <p>Heuristic profile-quality score. Low scores need a manual check before outreach.</p>
        </div>
      </div>

      <div className="metric-grid">
        <div className="metric"><p className="label">Candidates</p><p className="value">{rows.length}</p></div>
        <div className="metric"><p className="label">Below threshold ({TRUST_REVIEW_THRESHOLD})</p><p className="value">{flagged.length}</p></div>
      </div>

      <section className="panel scroll">
        <h2>Needs review ({flagged.length})</h2>
        {flagged.length ? (
          <table>
            <thead><tr><th>Candidate</th><th>Score</th><th>Flags</th></tr></thead>
            <tbody>
              {flagged.map(({ c, score, flags }) => (
                <tr key={c.id}>
                  <td>{c.name || <code>C-{c.id.slice(0, 8)}</code>}</td>
                  <td><span className={`pill ${score < 40 ? "no" : "maybe"}`}>{score}</span></td>
                  <td>{flags.join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No profiles below the trust threshold.</p>
        )}
      </section>
    </>
  );
}
