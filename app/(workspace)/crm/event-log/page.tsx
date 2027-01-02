import { requireRole } from "@/lib/access";
import { EVENT_CATEGORIES, EVENT_CATALOGUE } from "@/lib/events-catalogue";

type Ev = { id: number; occurred_at: string; category: string; event: string; subject_id: string | null };

export default async function EventLog() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db
    .from("app_events")
    .select("id,occurred_at,category,event,subject_id")
    .order("occurred_at", { ascending: false })
    .limit(500);
  const rows = (data as Ev[]) ?? [];

  const byCat = new Map<string, number>();
  for (const c of EVENT_CATEGORIES) byCat.set(c, 0);
  for (const r of rows) byCat.set(r.category, (byCat.get(r.category) ?? 0) + 1);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Event log</h1>
          <p>The structured analytics stream (`app_events`). Feeds recruiter / candidate / market trend reports.</p>
        </div>
      </div>

      <div className="metric-grid">
        {EVENT_CATEGORIES.map((c) => (
          <div className="metric" key={c}>
            <p className="label" style={{ textTransform: "capitalize" }}>{c}</p>
            <p className="value">{byCat.get(c) ?? 0}</p>
          </div>
        ))}
      </div>

      <section className="panel scroll">
        <h2>Recent events (latest {rows.length})</h2>
        {rows.length ? (
          <table>
            <thead><tr><th>When</th><th>Category</th><th>Event</th><th>Subject</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.occurred_at).toLocaleString()}</td>
                  <td style={{ textTransform: "capitalize" }}>{r.category}</td>
                  <td>{r.event}</td>
                  <td style={{ fontSize: "0.78rem", color: "var(--ws-muted)" }}>{r.subject_id ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No events logged yet. They accrue as people use the product.</p>
        )}
      </section>

      <section className="panel">
        <h2>Catalogue</h2>
        <ul>
          {EVENT_CATEGORIES.map((c) => (
            <li key={c}><strong style={{ textTransform: "capitalize" }}>{c}:</strong> {EVENT_CATALOGUE[c].join(", ")}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
