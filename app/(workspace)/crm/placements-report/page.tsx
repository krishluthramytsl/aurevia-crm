import { requireRole } from "@/lib/access";

type Placement = {
  job_order_id: string | null;
  client_id: string | null;
  bill_rate: number | null;
  pay_rate: number | null;
  revenue: number | null;
  status: string;
  created_at: string;
};
type Job = { id: string; created_at: string };
type Client = { id: string; name: string };

export default async function PlacementsReport() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: pl }, { data: jobs }, { data: clients }] = await Promise.all([
    db.from("placements").select("job_order_id,client_id,bill_rate,pay_rate,revenue,status,created_at").limit(100000),
    db.from("job_orders").select("id,created_at").limit(100000),
    db.from("clients").select("id,name").limit(100000),
  ]);
  const placements = (pl as Placement[]) ?? [];
  const jobCreated = new Map(((jobs as Job[]) ?? []).map((j) => [j.id, Date.parse(j.created_at)]));
  const clientName = new Map(((clients as Client[]) ?? []).map((c) => [c.id, c.name]));

  let revenue = 0;
  let marginSum = 0;
  let marginN = 0;
  let fillSum = 0;
  let fillN = 0;
  const byStatus = new Map<string, number>();
  const byClient = new Map<string, { n: number; revenue: number }>();

  for (const p of placements) {
    byStatus.set(p.status, (byStatus.get(p.status) ?? 0) + 1);
    if (p.revenue != null) revenue += p.revenue;
    if (p.bill_rate != null && p.pay_rate != null) {
      marginSum += p.bill_rate - p.pay_rate;
      marginN += 1;
    }
    const jc = p.job_order_id ? jobCreated.get(p.job_order_id) : undefined;
    if (jc) {
      const days = Math.max(0, Math.round((Date.parse(p.created_at) - jc) / 86400000));
      fillSum += days;
      fillN += 1;
    }
    if (p.client_id) {
      const e = byClient.get(p.client_id) ?? { n: 0, revenue: 0 };
      e.n += 1;
      e.revenue += p.revenue ?? 0;
      byClient.set(p.client_id, e);
    }
  }
  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });
  const clientRows = [...byClient.entries()].sort((a, b) => b[1].revenue - a[1].revenue);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Placements report</h1>
          <p>{placements.length} placements.</p>
        </div>
      </div>

      <section className="metric-grid">
        <div className="metric"><span>Placements</span><strong>{placements.length}</strong></div>
        <div className="metric"><span>Total revenue</span><strong>{fmt(revenue)}</strong></div>
        <div className="metric"><span>Avg margin (bill−pay)</span><strong>{marginN ? fmt(marginSum / marginN) : "—"}</strong></div>
        <div className="metric"><span>Avg time-to-fill (days)</span><strong>{fillN ? fmt(fillSum / fillN) : "—"}</strong></div>
      </section>

      <section className="metric-grid">
        {[...byStatus.entries()].map(([s, n]) => (
          <div className="metric" key={s}><span>{s.replace("_", " ")}</span><strong>{n}</strong></div>
        ))}
      </section>

      <section className="panel scroll">
        <h2>By client</h2>
        {clientRows.length ? (
          <table>
            <thead><tr><th>Client</th><th>Placements</th><th>Revenue</th></tr></thead>
            <tbody>
              {clientRows.map(([id, e]) => (
                <tr key={id}><td>{clientName.get(id) || id.slice(0, 8)}</td><td>{e.n}</td><td>{fmt(e.revenue)}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No placements yet.</p>
        )}
      </section>
    </>
  );
}
