import { requireRole } from "@/lib/access";

type Client = { id: string; name: string };
type Job = { client_id: string | null; status: string };
type Placement = { client_id: string | null; status: string };

export default async function ClientInsights() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: clients }, { data: jobs }, { data: placements }] = await Promise.all([
    db.from("clients").select("id,name").order("name", { ascending: true }).limit(500),
    db.from("job_orders").select("client_id,status").limit(5000),
    db.from("placements").select("client_id,status").limit(5000),
  ]);
  const cl = (clients as Client[]) ?? [];
  const jb = (jobs as Job[]) ?? [];
  const pl = (placements as Placement[]) ?? [];

  const openJobs = new Map<string, number>();
  const totalJobs = new Map<string, number>();
  for (const j of jb) {
    if (!j.client_id) continue;
    totalJobs.set(j.client_id, (totalJobs.get(j.client_id) ?? 0) + 1);
    if (j.status === "open") openJobs.set(j.client_id, (openJobs.get(j.client_id) ?? 0) + 1);
  }
  const activePlace = new Map<string, number>();
  const totalPlace = new Map<string, number>();
  for (const p of pl) {
    if (!p.client_id) continue;
    totalPlace.set(p.client_id, (totalPlace.get(p.client_id) ?? 0) + 1);
    if (p.status === "active") activePlace.set(p.client_id, (activePlace.get(p.client_id) ?? 0) + 1);
  }

  const rows = cl
    .map((c) => ({
      name: c.name,
      open: openJobs.get(c.id) ?? 0,
      jobs: totalJobs.get(c.id) ?? 0,
      active: activePlace.get(c.id) ?? 0,
      placed: totalPlace.get(c.id) ?? 0,
    }))
    .sort((a, b) => b.open - a.open || b.placed - a.placed);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Client insights</h1>
          <p>Open roles and placements per client.</p>
        </div>
      </div>

      <div className="metric-grid">
        <div className="metric"><p className="label">Clients</p><p className="value">{cl.length}</p></div>
        <div className="metric"><p className="label">Open roles</p><p className="value">{jb.filter((j) => j.status === "open").length}</p></div>
        <div className="metric"><p className="label">Active placements</p><p className="value">{pl.filter((p) => p.status === "active").length}</p></div>
        <div className="metric"><p className="label">Total placements</p><p className="value">{pl.length}</p></div>
      </div>

      <div className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Client</th><th>Open roles</th><th>Total roles</th><th>Active placements</th><th>Total placements</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name}>
                  <td>{r.name}</td>
                  <td>{r.open}</td>
                  <td>{r.jobs}</td>
                  <td>{r.active}</td>
                  <td>{r.placed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No clients yet.</p>
        )}
      </div>
    </>
  );
}
