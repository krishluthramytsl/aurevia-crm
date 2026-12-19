import { requireRole } from "@/lib/access";

type Event = { action: string; created_at: string };

export default async function Trends() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await db
    .from("audit_events")
    .select("action,created_at")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(5000);
  const events = (data as Event[]) ?? [];

  // Count by action family (prefix before the first dot) and by day.
  const byFamily = new Map<string, number>();
  const byDay = new Map<string, number>();
  for (const e of events) {
    const fam = (e.action || "other").split(".")[0];
    byFamily.set(fam, (byFamily.get(fam) ?? 0) + 1);
    const day = e.created_at.slice(0, 10);
    byDay.set(day, (byDay.get(day) ?? 0) + 1);
  }
  const families = [...byFamily.entries()].sort((a, b) => b[1] - a[1]);
  const days = [...byDay.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 14);
  const maxDay = Math.max(1, ...days.map((d) => d[1]));

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Activity trends</h1>
          <p>Platform activity over the last 30 days, from the audit log.</p>
        </div>
      </div>

      <div className="metric-grid">
        <div className="metric"><p className="label">Events (30d)</p><p className="value">{events.length}</p></div>
        <div className="metric"><p className="label">Activity types</p><p className="value">{families.length}</p></div>
        <div className="metric"><p className="label">Busiest day</p><p className="value">{maxDay}</p></div>
      </div>

      <section className="panel scroll">
        <h2>By activity type</h2>
        {families.length ? (
          <table>
            <thead><tr><th>Type</th><th>Count</th></tr></thead>
            <tbody>
              {families.map(([f, n]) => (
                <tr key={f}><td>{f}</td><td>{n}</td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No recent activity recorded.</p>
        )}
      </section>

      <section className="panel">
        <h2>Daily activity (last 14 days)</h2>
        {days.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            {days.map(([d, n]) => (
              <div key={d} style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontSize: "0.82rem" }}>
                <span style={{ width: 90, color: "var(--ws-muted)" }}>{d}</span>
                <span style={{ height: 14, width: `${Math.round((n / maxDay) * 100)}%`, minWidth: 2, background: "var(--accent, #2b59ff)", borderRadius: 4 }} />
                <span>{n}</span>
              </div>
            ))}
          </div>
        ) : (
          <p>No activity yet.</p>
        )}
      </section>
    </>
  );
}
