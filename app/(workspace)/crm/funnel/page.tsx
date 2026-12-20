import { requireRole } from "@/lib/access";

type Row = { stage: string };

const ORDER = ["submitted", "screening", "interview", "offer", "placed"];
const LABEL: Record<string, string> = {
  submitted: "Submitted",
  screening: "Screening",
  interview: "Interview",
  offer: "Offer",
  placed: "Placed",
  rejected: "Rejected",
};

export default async function Funnel() {
  const { db } = await requireRole(["super_admin", "admin"]);
  const { data } = await db.from("submissions").select("stage").limit(100000);
  const rows = (data as Row[]) ?? [];

  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.stage] = (counts[r.stage] ?? 0) + 1;
  const total = rows.length;
  const rejected = counts["rejected"] ?? 0;

  // Funnel: reached-stage = at this stage or further along the positive path.
  const reached: Record<string, number> = {};
  for (let i = ORDER.length - 1; i >= 0; i--) {
    const s = ORDER[i];
    reached[s] = (counts[s] ?? 0) + (i < ORDER.length - 1 ? reached[ORDER[i + 1]] : 0);
  }
  const topValue = reached[ORDER[0]] || 1;

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Pipeline funnel</h1>
          <p>Submissions by stage. {total} total, {rejected} rejected.</p>
        </div>
      </div>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Stage funnel</h2>
        {total ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.8rem" }}>
            {ORDER.map((s, i) => {
              const n = reached[s];
              const pctOfTop = Math.round((n / topValue) * 100);
              const prev = i > 0 ? reached[ORDER[i - 1]] : null;
              const conv = prev ? Math.round((n / (prev || 1)) * 100) : null;
              return (
                <li key={s}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem" }}>
                    <span>{LABEL[s]}</span>
                    <span>{n}{conv !== null ? ` · ${conv}% from ${LABEL[ORDER[i - 1]]}` : ""}</span>
                  </div>
                  <div style={{ height: 14, background: "var(--ws-border, #eee)", borderRadius: 7, overflow: "hidden" }}>
                    <div style={{ width: `${pctOfTop}%`, height: "100%", background: "var(--accent, #2b59ff)" }} />
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p>No submissions yet.</p>
        )}
      </section>

      <section className="metric-grid">
        {ORDER.concat("rejected").map((s) => (
          <div className="metric" key={s}>
            <span>{LABEL[s]}</span>
            <strong>{counts[s] ?? 0}</strong>
          </div>
        ))}
      </section>
    </>
  );
}
