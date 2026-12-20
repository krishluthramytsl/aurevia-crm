import { requireRole } from "@/lib/access";
import { scanWording } from "@/lib/wording";

type Job = { id: string; title: string; description: string | null };

export default async function WordingCheck({
  searchParams,
}: {
  searchParams: Promise<{ text?: string; job?: string }>;
}) {
  const [{ db }, sp] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);

  const { data: jobsData } = await db
    .from("job_orders")
    .select("id,title,description")
    .order("created_at", { ascending: false })
    .limit(500);
  const jobs = (jobsData as Job[]) ?? [];

  const selectedJob = sp.job ? jobs.find((j) => j.id === sp.job) : undefined;
  const text = selectedJob?.description ?? sp.text ?? "";
  const findings = text ? scanWording(text) : [];
  const scanned = Boolean(text);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Inclusive wording check</h1>
          <p>Flags biased or exclusionary language in a job description. Advisory only.</p>
        </div>
      </div>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Scan a job</h2>
        <form method="get" style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <select name="job" defaultValue={sp.job ?? ""} style={{ flex: 1, minWidth: 220 }} aria-label="Job">
            <option value="">Select a job…</option>
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
          <button type="submit" className="btn-primary">Scan job</button>
        </form>
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Or paste text</h2>
        <form method="get" className="form">
          <textarea name="text" rows={5} defaultValue={sp.job ? "" : sp.text ?? ""} placeholder="Paste a job description…" />
          <div><button type="submit" className="btn-primary">Scan text</button></div>
        </form>
      </section>

      {scanned && (
        <section className="panel scroll">
          <h2>Results</h2>
          {findings.length ? (
            <>
              <div className="notice err" role="status">{findings.length} flagged term(s). Consider rewording.</div>
              <table>
                <thead><tr><th>Term</th><th>Category</th><th>Suggestion</th></tr></thead>
                <tbody>
                  {findings.map((f) => (
                    <tr key={f.term}>
                      <td><strong>{f.term}</strong></td>
                      <td><span className="pill">{f.category}</span></td>
                      <td>{f.suggestion}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <div className="notice ok" role="status">No flagged wording found.</div>
          )}
        </section>
      )}
    </>
  );
}
