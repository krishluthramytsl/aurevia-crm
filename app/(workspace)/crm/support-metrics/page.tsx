import { requireRole } from "@/lib/access";

type Ticket = { status: string; priority: string; created_at: string; updated_at: string };

export default async function SupportMetrics() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db
    .from("support_tickets")
    .select("status,priority,created_at,updated_at")
    .limit(5000);
  const rows = (data as Ticket[]) ?? [];

  const now = Date.now();
  const open = rows.filter((t) => t.status === "open" || t.status === "pending");
  const dayMs = 24 * 60 * 60 * 1000;
  const stale = open.filter((t) => now - new Date(t.updated_at).getTime() > dayMs);

  const byStatus = new Map<string, number>();
  for (const t of rows) byStatus.set(t.status, (byStatus.get(t.status) ?? 0) + 1);

  const resolved = rows.filter((t) => t.status === "resolved" || t.status === "closed");
  const avgHours = resolved.length
    ? Math.round(
        resolved.reduce((s, t) => s + (new Date(t.updated_at).getTime() - new Date(t.created_at).getTime()), 0) /
          resolved.length /
          (60 * 60 * 1000)
      )
    : 0;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Support metrics</h1>
          <p>Queue health and resolution time.</p>
        </div>
      </div>

      <div className="metric-grid">
        <div className="metric"><p className="label">Open + pending</p><p className="value">{open.length}</p></div>
        <div className="metric"><p className="label">Stale &gt;24h</p><p className="value">{stale.length}</p></div>
        <div className="metric"><p className="label">Resolved/closed</p><p className="value">{resolved.length}</p></div>
        <div className="metric"><p className="label">Avg resolve (hrs)</p><p className="value">{avgHours}</p></div>
      </div>

      <section className="panel scroll">
        <h2>By status</h2>
        <table>
          <thead><tr><th>Status</th><th>Count</th></tr></thead>
          <tbody>
            {["open", "pending", "resolved", "closed"].map((s) => (
              <tr key={s}><td><span className={`pill ${s}`}>{s}</span></td><td>{byStatus.get(s) ?? 0}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
