import { requireRole } from "@/lib/access";

type Candidate = { status: string; domain: string | null; visa_status: string | null };

function tally(rows: Candidate[], key: (c: Candidate) => string | null) {
  const m = new Map<string, number>();
  for (const r of rows) {
    const k = key(r) || "Unspecified";
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

export default async function CandidateReport() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db.from("candidates").select("status,domain,visa_status").limit(100000);
  const rows = (data as Candidate[]) ?? [];

  const byStatus = tally(rows, (c) => c.status);
  const byDomain = tally(rows, (c) => c.domain).slice(0, 20);
  const byVisa = tally(rows, (c) => c.visa_status);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Candidate report</h1>
          <p>{rows.length} candidates in the pipeline.</p>
        </div>
      </div>

      <section className="metric-grid">
        {byStatus.map(([s, n]) => (
          <div className="metric" key={s}><span>{s.replace("_", " ")}</span><strong>{n}</strong></div>
        ))}
      </section>

      <section className="panel scroll">
        <h2>By domain</h2>
        {byDomain.length ? (
          <table>
            <thead><tr><th>Domain</th><th>Count</th></tr></thead>
            <tbody>{byDomain.map(([d, n]) => <tr key={d}><td>{d}</td><td>{n}</td></tr>)}</tbody>
          </table>
        ) : <p>No data.</p>}
      </section>

      <section className="panel scroll">
        <h2>By visa status</h2>
        {byVisa.length ? (
          <table>
            <thead><tr><th>Visa</th><th>Count</th></tr></thead>
            <tbody>{byVisa.map(([v, n]) => <tr key={v}><td>{v}</td><td>{n}</td></tr>)}</tbody>
          </table>
        ) : <p>No data.</p>}
      </section>
    </>
  );
}
