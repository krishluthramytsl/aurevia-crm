import { requireRole } from "@/lib/access";

type Job = { title: string; location: string | null; status: string; openings: number; employment_type: string };

function topN(map: Map<string, number>, n: number) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

export default async function Demand() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data }, { data: candData }] = await Promise.all([
    db.from("job_orders").select("title,location,status,openings,employment_type").limit(100000),
    db.from("candidates").select("domain,status").limit(100000),
  ]);
  const jobs = (data as Job[]) ?? [];
  const cands = (candData as { domain: string | null; status: string | null }[]) ?? [];
  const open = jobs.filter((j) => j.status === "open");

  const byTitle = new Map<string, number>();
  const byLocation = new Map<string, number>();
  const byStatus = new Map<string, number>();
  const byType = new Map<string, number>();
  let openSeats = 0;
  for (const j of jobs) byStatus.set(j.status, (byStatus.get(j.status) ?? 0) + 1);
  for (const j of open) {
    byTitle.set(j.title, (byTitle.get(j.title) ?? 0) + (j.openings || 1));
    const loc = j.location || "Unspecified";
    byLocation.set(loc, (byLocation.get(loc) ?? 0) + (j.openings || 1));
    byType.set(j.employment_type, (byType.get(j.employment_type) ?? 0) + 1);
    openSeats += j.openings || 1;
  }

  // Supply vs demand: per top-demand title, approx candidate supply by matching
  // a significant title token against candidate domain.
  const domains = cands.map((c) => (c.domain || "").toLowerCase());
  const supplyFor = (title: string) => {
    const tokens = title.toLowerCase().split(/[^a-z0-9+#.]+/).filter((t) => t.length >= 4);
    if (!tokens.length) return 0;
    return domains.filter((d) => d && tokens.some((t) => d.includes(t))).length;
  };
  const supplyDemand = topN(byTitle, 12).map(([title, seats]) => ({ title, seats, supply: supplyFor(title) }));
  const candCount = cands.length;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Demand</h1>
          <p>{open.length} open roles, {openSeats} seats to fill.</p>
        </div>
      </div>

      <section className="metric-grid">
        {[...byStatus.entries()].map(([s, n]) => (
          <div className="metric" key={s}><span>{s.replace("_", " ")}</span><strong>{n}</strong></div>
        ))}
      </section>

      <section className="metric-grid">
        <div className="metric"><span>Open seats (demand)</span><strong>{openSeats}</strong></div>
        <div className="metric"><span>Candidates (supply)</span><strong>{candCount}</strong></div>
        <div className="metric"><span>Supply : demand</span><strong>{openSeats ? (candCount / openSeats).toFixed(1) : "—"}×</strong></div>
      </section>

      <section className="panel scroll">
        <h2>Supply vs demand by role (approx)</h2>
        {supplyDemand.length ? (
          <table>
            <thead><tr><th>Title</th><th>Open seats</th><th>Candidate supply</th><th>Gap</th></tr></thead>
            <tbody>{supplyDemand.map((r) => (
              <tr key={r.title}><td>{r.title}</td><td>{r.seats}</td><td>{r.supply}</td>
                <td>{r.supply - r.seats >= 0 ? <span className="pill qualified">+{r.supply - r.seats}</span> : <span className="pill rejected">{r.supply - r.seats}</span>}</td></tr>
            ))}</tbody>
          </table>
        ) : <p>No open roles.</p>}
        <p style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>Supply approximated by matching role keywords against candidate domain.</p>
      </section>

      <section className="panel scroll">
        <h2>Top open roles by seats</h2>
        {byTitle.size ? (
          <table>
            <thead><tr><th>Title</th><th>Seats</th></tr></thead>
            <tbody>{topN(byTitle, 20).map(([t, n]) => <tr key={t}><td>{t}</td><td>{n}</td></tr>)}</tbody>
          </table>
        ) : <p>No open roles.</p>}
      </section>

      <section className="panel scroll">
        <h2>Open seats by location</h2>
        {byLocation.size ? (
          <table>
            <thead><tr><th>Location</th><th>Seats</th></tr></thead>
            <tbody>{topN(byLocation, 20).map(([t, n]) => <tr key={t}><td>{t}</td><td>{n}</td></tr>)}</tbody>
          </table>
        ) : <p>No open roles.</p>}
      </section>

      <section className="metric-grid">
        {[...byType.entries()].map(([t, n]) => (
          <div className="metric" key={t}><span>{t.replace("_", " ")}</span><strong>{n}</strong></div>
        ))}
      </section>
    </>
  );
}
