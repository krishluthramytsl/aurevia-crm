import { requireRole } from "@/lib/access";

type Job = { id: string; title: string; client_id: string; min_rate: number | null; max_rate: number | null; status: string };
type Client = { id: string; name: string };

function hasBand(j: Job) {
  return (j.min_rate != null && j.min_rate > 0) || (j.max_rate != null && j.max_rate > 0);
}

export default async function PayTransparency() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: jo }, { data: cl }] = await Promise.all([
    db.from("job_orders").select("id,title,client_id,min_rate,max_rate,status").eq("status", "open").limit(100000),
    db.from("clients").select("id,name").limit(100000),
  ]);
  const jobs = (jo as Job[]) ?? [];
  const clientName = new Map(((cl as Client[]) ?? []).map((c) => [c.id, c.name]));

  const missing = jobs.filter((j) => !hasBand(j));
  const pct = jobs.length ? Math.round(((jobs.length - missing.length) / jobs.length) * 100) : 100;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Pay transparency</h1>
          <p>Every open role should publish a salary band.</p>
        </div>
      </div>

      <section className="metric-grid">
        <div className="metric"><span>Open roles</span><strong>{jobs.length}</strong></div>
        <div className="metric"><span>With a band</span><strong>{jobs.length - missing.length}</strong></div>
        <div className="metric"><span>Missing a band</span><strong>{missing.length}</strong></div>
        <div className="metric"><span>Compliant</span><strong>{pct}%</strong></div>
      </section>

      <section className="panel scroll">
        <h2>Open roles missing a salary band</h2>
        {missing.length ? (
          <table>
            <thead><tr><th>Title</th><th>Client</th></tr></thead>
            <tbody>
              {missing.map((j) => (
                <tr key={j.id}><td>{j.title}</td><td>{clientName.get(j.client_id) || "—"}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="notice ok" role="status">Every open role publishes a salary band.</div>
        )}
      </section>
    </>
  );
}
