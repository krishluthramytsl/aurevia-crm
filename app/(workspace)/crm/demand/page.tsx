import { requireRole } from "@/lib/access";

type Job = { title: string; location: string | null; status: string; openings: number; employment_type: string };

function topN(map: Map<string, number>, n: number) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

export default async function Demand() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db
    .from("job_orders")
    .select("title,location,status,openings,employment_type")
    .limit(100000);
  const jobs = (data as Job[]) ?? [];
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
