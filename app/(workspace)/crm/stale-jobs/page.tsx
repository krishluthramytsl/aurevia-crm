import { requireRole } from "@/lib/access";

type Job = { id: string; title: string; client_id: string; status: string; created_at: string };
type Client = { id: string; name: string };
type Sub = { job_order_id: string; created_at: string };

const DAYS = 30;

export default async function StaleJobs() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: jo }, { data: cl }, { data: su }] = await Promise.all([
    db.from("job_orders").select("id,title,client_id,status,created_at").eq("status", "open").limit(100000),
    db.from("clients").select("id,name").limit(100000),
    db.from("submissions").select("job_order_id,created_at").limit(100000),
  ]);
  const jobs = (jo as Job[]) ?? [];
  const clientName = new Map(((cl as Client[]) ?? []).map((c) => [c.id, c.name]));
  const lastSub = new Map<string, number>();
  for (const s of (su as Sub[]) ?? []) {
    const t = Date.parse(s.created_at);
    if (!lastSub.has(s.job_order_id) || t > lastSub.get(s.job_order_id)!) lastSub.set(s.job_order_id, t);
  }

  const cutoff = Date.now() - DAYS * 86400000;
  const stale = jobs
    .map((j) => ({ ...j, last: lastSub.get(j.id) ?? null }))
    .filter((j) => j.last == null || j.last < cutoff)
    .sort((a, b) => (a.last ?? 0) - (b.last ?? 0));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Stale jobs</h1>
          <p>{stale.length} open roles with no submission in {DAYS} days.</p>
        </div>
      </div>

      <section className="panel scroll">
        {stale.length ? (
          <table>
            <thead><tr><th>Title</th><th>Client</th><th>Opened</th><th>Last submission</th></tr></thead>
            <tbody>
              {stale.slice(0, 500).map((j) => (
                <tr key={j.id}>
                  <td>{j.title}</td>
                  <td>{clientName.get(j.client_id) || "—"}</td>
                  <td>{new Date(j.created_at).toLocaleDateString()}</td>
                  <td>{j.last ? new Date(j.last).toLocaleDateString() : "none"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No stale open roles.</p>
        )}
      </section>
    </>
  );
}
