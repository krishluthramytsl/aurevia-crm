import { requireRole } from "@/lib/access";

export default async function Exports() {
  await requireRole(["super_admin", "admin"]);
  return (
    <>
      <div className="ws-head">
        <div>
          <h1>Exports</h1>
          <p>Download CRM data as CSV.</p>
        </div>
      </div>
      <section className="panel">
        <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <li>
            <a className="btn-primary" href="/crm/export/candidates" download>Candidates CSV</a>
            <p style={{ fontSize: "0.82rem", color: "var(--ws-muted)", margin: "0.3rem 0 0" }}>Name, email, status, created date.</p>
          </li>
          <li>
            <a className="btn-primary" href="/crm/export/clients" download>Clients CSV</a>
            <p style={{ fontSize: "0.82rem", color: "var(--ws-muted)", margin: "0.3rem 0 0" }}>Name, created date.</p>
          </li>
          <li>
            <a className="btn-primary" href="/crm/export/jobs" download>Job orders CSV</a>
            <p style={{ fontSize: "0.82rem", color: "var(--ws-muted)", margin: "0.3rem 0 0" }}>Title, status, created date.</p>
          </li>
        </ul>
      </section>
    </>
  );
}
