import { requireRole } from "@/lib/access";
import { SubmitButton } from "@/components/ui/submit-button";
import { seedDemo, purgeDemo } from "./actions";

export default async function DemoData({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ db }, { status }] = await Promise.all([requireRole(["super_admin", "admin"]), searchParams]);
  const [clients, jobs, cands] = await Promise.all([
    db.from("clients").select("*", { count: "exact", head: true }).ilike("name", "[DEMO]%"),
    db.from("job_orders").select("*", { count: "exact", head: true }).ilike("title", "[DEMO]%"),
    db.from("candidates").select("*", { count: "exact", head: true }).ilike("name", "[DEMO]%"),
  ]);

  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Demo data</h1>
          <p>Seed clearly-marked sample records to try the CRM. Every row is prefixed “[DEMO]”.</p>
        </div>
      </div>
      {status === "seeded" && <div className="notice ok" role="status">Demo data added.</div>}
      {status === "purged" && <div className="notice ok" role="status">Demo data removed.</div>}
      {status === "error" && <div className="notice err" role="alert">Action failed. You may lack permission.</div>}

      <section className="metric-grid">
        <div className="metric"><span>Demo clients</span><strong>{clients.count ?? 0}</strong></div>
        <div className="metric"><span>Demo jobs</span><strong>{jobs.count ?? 0}</strong></div>
        <div className="metric"><span>Demo candidates</span><strong>{cands.count ?? 0}</strong></div>
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Seed sample data</h2>
        <p>Adds 2 clients, 3 job orders and 3 candidates, all prefixed “[DEMO]”. Run it again to add another set.</p>
        <form action={seedDemo}>
          <SubmitButton pendingLabel="Seeding…">Add demo data</SubmitButton>
        </form>
        <p style={{ fontSize: "0.8rem", color: "var(--ws-muted)", marginBottom: 0 }}>
          Every demo row is prefixed “[DEMO]”.
        </p>
      </section>

      <section className="panel">
        <h2 style={{ marginTop: 0 }}>Remove demo data</h2>
        <p>Deletes every “[DEMO]” client (and its jobs) and every “[DEMO]” candidate. This cannot be undone.</p>
        <form action={purgeDemo}>
          <SubmitButton pendingLabel="Removing…">Delete all demo data</SubmitButton>
        </form>
      </section>
    </>
  );
}
