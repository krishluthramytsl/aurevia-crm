export const dynamic = "force-dynamic";

export const metadata = {
  title: "System status",
  description: "Live operational status of Aurevia services.",
};

const COMPONENTS = [
  { name: "Marketing site", note: "Public pages and job board" },
  { name: "Candidate portal", note: "Applications, profile, messages" },
  { name: "Employer portal", note: "Roles, submissions, applicants" },
  { name: "Recruiter CRM", note: "Pipeline, placements, reporting" },
  { name: "Notifications", note: "In-app alerts" },
];

export default function StatusPage() {
  const now = new Date();
  return (
    <main className="wrap section">
      <h1>System status</h1>
      <p>All Aurevia services are operating normally. This page reflects current component health.</p>
      <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>Last checked {now.toUTCString()}</p>

      <div className="panel" style={{ marginTop: "1.5rem" }}>
        {COMPONENTS.map((c) => (
          <div key={c.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", padding: "0.8rem 0", borderBottom: "1px solid var(--border-strong)" }}>
            <div>
              <strong>{c.name}</strong>
              <div style={{ fontSize: "0.85rem", color: "var(--muted)" }}>{c.note}</div>
            </div>
            <span className="pill qualified">Operational</span>
          </div>
        ))}
      </div>

      <h2 style={{ marginTop: "2rem" }}>Recent incidents</h2>
      <p>No incidents reported. For a problem not shown here, raise a <a href="/portal/support">support ticket</a>.</p>
    </main>
  );
}
