import Link from "next/link";
import { requireRole } from "@/lib/access";
import { catalog } from "@/lib/catalog";
import { SubmitButton } from "@/components/ui/submit-button";
import { enrollInService } from "./actions";

const STAGES = ["onboarding", "active", "completed"] as const;
const STAGE_LABEL: Record<string, string> = {
  onboarding: "Onboarding",
  active: "In progress",
  completed: "Completed",
  closed: "Closed",
};

export default async function Portal({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { db, profile } = await requireRole(["user"]);
  const [{ data, error }, services, { status }] = await Promise.all([
    db
      .from("enrollments")
      .select("id,title,status,next_action,created_at")
      .order("created_at", { ascending: false })
      .limit(50),
    catalog(),
    searchParams,
  ]);
  if (error) throw new Error("Could not load enrollments");
  const items = data ?? [];
  const openTitles = new Set(
    items.filter((i) => i.status === "onboarding" || i.status === "active").map((i) => i.title),
  );
  const available = services.filter((s) => !openTitles.has(s.title));

  const active = items.filter((i) => i.status === "onboarding" || i.status === "active").length;
  const done = items.filter((i) => i.status === "completed").length;

  return (
    <>
      <h1>My services</h1>
      <p>Welcome{profile.full_name ? `, ${profile.full_name}` : ""}. Track your engagements and next actions here.</p>

      {status === "enrolled" && <div className="notice" role="status">You&apos;re enrolled. Your advisor will be in touch.</div>}
      {status === "dup" && <div className="notice" role="status">You already have that service in progress.</div>}
      {status === "error" && <div className="notice err" role="alert">Could not enroll. Please try again.</div>}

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

      {available.length > 0 && (
        <section className="panel">
          <h2 style={{ marginTop: 0 }}>Enroll in a service</h2>
          <p>Add a program to your plan. Your advisor picks it up from here.</p>
          <form className="form" action={enrollInService}>
            <label>
              Service
              <select name="service" required defaultValue="">
                <option value="" disabled>Choose a service…</option>
                {available.map((s) => (
                  <option value={s.slug} key={s.slug}>{s.title}</option>
                ))}
              </select>
            </label>
            <div><SubmitButton pendingLabel="Enrolling…">Enroll</SubmitButton></div>
          </form>
        </section>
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
