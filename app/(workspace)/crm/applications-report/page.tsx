import { requireRole } from "@/lib/access";

const STATUSES = ["Received", "Reviewing", "Shortlisted", "Declined", "Withdrawn"] as const;

export default async function ApplicationsReport() {
  const { db } = await requireRole(["super_admin", "admin"]);

  async function count(filter?: (typeof STATUSES)[number]): Promise<number> {
    try {
      let q = db.from("job_applications").select("*", { count: "exact", head: true });
      if (filter) q = q.eq("status", filter);
      const { count: c } = await q;
      return c ?? 0;
    } catch {
      return 0;
    }
  }

  const [total, ...byStatus] = await Promise.all([count(), ...STATUSES.map((s) => count(s))]);
  const counts = Object.fromEntries(STATUSES.map((s, i) => [s, byStatus[i]])) as Record<(typeof STATUSES)[number], number>;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const withdrawnRate = pct(counts.Withdrawn);
  const shortlistRate = pct(counts.Shortlisted);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Applications report</h1>
          <p>Public job applications by status. Watch the withdrawal and shortlist rates.</p>
        </div>
      </div>

      <div className="metric-grid">
        <div className="metric"><p className="label">Total</p><p className="value">{total}</p></div>
        <div className="metric"><p className="label">Shortlist rate</p><p className="value">{shortlistRate}%</p></div>
        <div className="metric"><p className="label">Withdrawn rate</p><p className="value">{withdrawnRate}%</p></div>
      </div>

      <section className="panel scroll">
        <h2>By status</h2>
        <table>
          <thead><tr><th>Status</th><th>Count</th><th>Share</th></tr></thead>
          <tbody>
            {STATUSES.map((s) => (
              <tr key={s}>
                <td>{s}</td>
                <td>{counts[s]}</td>
                <td>{pct(counts[s])}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
