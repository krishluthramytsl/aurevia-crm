import { requireRole } from "@/lib/access";

type Event = { id: string; actor: string | null; action: string; record_id: string | null; created_at: string };

export default async function AuditLog({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const [{ db }, { q }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const term = (q ?? "").trim();

  let query = db
    .from("audit_events")
    .select("id,actor,action,record_id,created_at")
    .order("created_at", { ascending: false })
    .limit(300);
  if (term) query = query.ilike("action", `%${term}%`);
  const { data } = await query;
  const rows = (data as Event[]) ?? [];

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Audit log</h1>
          <p>Recent recorded actions. Newest first.</p>
        </div>
      </div>

      <form method="get" className="panel" style={{ display: "flex", gap: "0.5rem" }}>
        <input name="q" defaultValue={term} placeholder="Filter by action, e.g. offer" style={{ flex: 1 }} aria-label="Filter actions" />
        <button type="submit" className="btn-primary">Filter</button>
      </form>

      <section className="panel scroll">
        {rows.length ? (
          <table>
            <thead><tr><th>When</th><th>Action</th><th>Record</th></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>{new Date(e.created_at).toLocaleString()}</td>
                  <td><span className="pill">{e.action}</span></td>
                  <td>{e.record_id ? e.record_id.slice(0, 8) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p>No events{term ? ` matching “${term}”` : ""}.</p>
        )}
      </section>
    </>
  );
}
