import { requireRole } from "@/lib/access";

type Sub = { job_order_id: string; rate: number | null };
type Job = { id: string; title: string };

type Agg = { title: string; n: number; sum: number; min: number; max: number };

export default async function RateTrends() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: subs }, { data: jobs }, { data: placed }] = await Promise.all([
    db.from("submissions").select("job_order_id,rate").not("rate", "is", null).limit(100000),
    db.from("job_orders").select("id,title").limit(100000),
    db.from("placements").select("bill_rate,pay_rate,created_at").not("bill_rate", "is", null).limit(100000),
  ]);
  // Fee / day-rate trend by month from actual placements (bill - pay margin).
  const feeByMonth = new Map<string, { n: number; bill: number; margin: number }>();
  for (const p of (placed as { bill_rate: number | null; pay_rate: number | null; created_at: string }[]) ?? []) {
    if (p.bill_rate == null) continue;
    const m = p.created_at.slice(0, 7);
    const a = feeByMonth.get(m) ?? { n: 0, bill: 0, margin: 0 };
    a.n += 1;
    a.bill += p.bill_rate;
    a.margin += p.bill_rate - (p.pay_rate ?? 0);
    feeByMonth.set(m, a);
  }
  const feeMonths = [...feeByMonth.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 12);
  const titleOf = new Map(((jobs as Job[]) ?? []).map((j) => [j.id, j.title]));

  const byTitle = new Map<string, Agg>();
  let overallN = 0;
  let overallSum = 0;
  for (const s of (subs as Sub[]) ?? []) {
    if (s.rate == null) continue;
    const title = titleOf.get(s.job_order_id) || "Unknown";
    const a = byTitle.get(title) ?? { title, n: 0, sum: 0, min: s.rate, max: s.rate };
    a.n += 1;
    a.sum += s.rate;
    a.min = Math.min(a.min, s.rate);
    a.max = Math.max(a.max, s.rate);
    byTitle.set(title, a);
    overallN += 1;
    overallSum += s.rate;
  }
  const rows = [...byTitle.values()].sort((a, b) => b.sum / b.n - a.sum / a.n);
  const fmt = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 0 });

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Rate trends</h1>
          <p>Average submitted rate by role. {overallN} rated submissions.</p>
        </div>
      </div>

      {overallN > 0 && (
        <section className="metric-grid">
          <div className="metric"><span>Rated submissions</span><strong>{overallN}</strong></div>
          <div className="metric"><span>Overall avg rate</span><strong>{fmt(overallSum / overallN)}</strong></div>
          <div className="metric"><span>Distinct roles</span><strong>{rows.length}</strong></div>
        </section>
      )}

      <section className="panel scroll">
        <h2>Placed fee / day-rate trend by month</h2>
        {feeMonths.length ? (
          <table>
            <thead><tr><th>Month</th><th>Placements</th><th>Avg bill rate</th><th>Avg margin</th></tr></thead>
            <tbody>
              {feeMonths.map(([m, a]) => (
                <tr key={m}><td>{m}</td><td>{a.n}</td><td>{fmt(a.bill / a.n)}</td><td>{fmt(a.margin / a.n)}</td></tr>
              ))}
            </tbody>
          </table>
        ) : <p>No placements with a bill rate yet.</p>}
      </section>

      <section className="panel scroll">
        <h2>By role</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>Role</th><th>Count</th><th>Avg</th><th>Min</th><th>Max</th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.title}>
                  <td>{a.title}</td>
                  <td>{a.n}</td>
                  <td>{fmt(a.sum / a.n)}</td>
                  <td>{fmt(a.min)}</td>
                  <td>{fmt(a.max)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No rated submissions yet.</p>
        )}
      </section>
    </>
  );
}
