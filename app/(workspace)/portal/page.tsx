import Link from "next/link";
import { requireRole } from "@/lib/access";

const STAGES = ["onboarding", "active", "completed"] as const;
const STAGE_LABEL: Record<string, string> = {
  onboarding: "Onboarding",
  active: "In progress",
  completed: "Completed",
  closed: "Closed",
};

export default async function Portal() {
  const { db, profile } = await requireRole(["user"]);
  const { data, error } = await db
    .from("enrollments")
    .select("id,title,status,next_action,created_at")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error("Could not load enrollments");
  const items = data ?? [];

  const active = items.filter((i) => i.status === "onboarding" || i.status === "active").length;
  const done = items.filter((i) => i.status === "completed").length;

  return (
    <>
      <h1>My services</h1>
      <p>Welcome{profile.full_name ? `, ${profile.full_name}` : ""}. Track your engagements and next actions here.</p>

      <div className="metric-grid">
        <div className="metric"><span className="label">Enrollments</span><span className="value">{items.length}</span></div>
        <div className="metric"><span className="label">In progress</span><span className="value">{active}</span></div>
        <div className="metric"><span className="label">Completed</span><span className="value">{done}</span></div>
      </div>

      {items.length ? (
        items.map((item) => {
          const idx = STAGES.indexOf(item.status as (typeof STAGES)[number]);
          return (
            <section className="panel" key={item.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.6rem" }}>
                <h2 style={{ margin: 0 }}>{item.title}</h2>
                <span className={`pill ${item.status}`}>{STAGE_LABEL[item.status] || item.status}</span>
              </div>
              {item.status !== "closed" && (
                <div className="ws-steps" style={{ marginTop: "0.9rem" }}>
                  {STAGES.map((s, i) => (
                    <span key={s} className={`ws-step${i <= idx ? " done" : ""}`}>{STAGE_LABEL[s]}</span>
                  ))}
                </div>
              )}
              {item.next_action && (
                <p style={{ marginTop: "0.8rem" }}>
                  <strong>Next action:</strong> {item.next_action}
                </p>
              )}
            </section>
          );
        })
      ) : (
        <div className="panel"><p>Your services will appear here after enrollment. Your advisor will be in touch.</p></div>
      )}

      <div className="panel">
        <p style={{ margin: 0 }}>
          Need help? <Link href="/portal/messages">Message your advisor</Link> or{" "}
          <Link href="/portal/concerns">raise a concern</Link>.
        </p>
      </div>
    </>
  );
}
