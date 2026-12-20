import { requireRole } from "@/lib/access";

type Client = { id: string; name: string; status: string };
type Job = { client_id: string; status: string };
type Placement = { client_id: string | null };

export default async function ClientHealth() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const [{ data: cl }, { data: jo }, { data: pl }] = await Promise.all([
    db.from("clients").select("id,name,status").order("name", { ascending: true }).limit(100000),
    db.from("job_orders").select("client_id,status").limit(100000),
    db.from("placements").select("client_id").limit(100000),
  ]);
  const clients = (cl as Client[]) ?? [];
  const openByClient = new Map<string, number>();
  for (const j of (jo as Job[]) ?? []) {
    if (j.status === "open") openByClient.set(j.client_id, (openByClient.get(j.client_id) ?? 0) + 1);
  }
  const placedByClient = new Map<string, number>();
  for (const p of (pl as Placement[]) ?? []) {
    if (p.client_id) placedByClient.set(p.client_id, (placedByClient.get(p.client_id) ?? 0) + 1);
  }

  const rows = clients
    .map((c) => ({ ...c, open: openByClient.get(c.id) ?? 0, placed: placedByClient.get(c.id) ?? 0 }))
    .sort((a, b) => b.open - a.open || b.placed - a.placed);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Client health</h1>
          <p>{clients.length} clients. Open roles and placements per account.</p>
        </div>
      </div>

      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>Client</th><th>Status</th><th>Open roles</th><th>Placements</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td><span className={`pill ${c.status}`}>{c.status}</span></td>
                  <td>{c.open}</td>
                  <td>{c.placed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No clients yet.</p>
        )}
      </section>
    </>
  );
}
