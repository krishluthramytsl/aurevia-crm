import Link from "next/link";

export const metadata = {
  title: "For staffing agencies",
  description: "Run your bench sales and recruitment desk on one platform — candidates, clients, submissions and placements in one place.",
};

const FEATURES = [
  { h: "One desk, end to end", p: "Track candidates, clients, job orders, submissions and placements without juggling spreadsheets." },
  { h: "Bench sales built in", p: "Market your bench, log submissions, and watch interview-to-offer conversion per consultant." },
  { h: "Team & roles", p: "Give recruiters, admins and owners the right access with role-based permissions." },
  { h: "Pipeline visibility", p: "See every candidate's stage, every client's open roles, and where deals stall." },
];

const STEPS = [
  "Create your agency account and invite your team.",
  "Add your clients and their open job orders.",
  "Load your bench and start submitting candidates.",
  "Track interviews, offers and placements to close.",
];

export default function ForAgencies() {
  return (
    <main id="main-content" className="wrap" style={{ maxWidth: 960, margin: "0 auto", padding: "6rem 1.25rem 4rem" }}>
      <header style={{ textAlign: "center", marginBottom: "3rem" }}>
        <p style={{ textTransform: "uppercase", letterSpacing: "0.1em", fontSize: "0.8rem", color: "var(--muted, #666)" }}>For staffing agencies</p>
        <h1 style={{ fontSize: "2.4rem", margin: "0.5rem 0" }}>Run your whole desk in one place</h1>
        <p style={{ fontSize: "1.1rem", color: "var(--muted, #666)", maxWidth: 640, margin: "0 auto" }}>
          Bench sales, recruitment and placements — candidates, clients and submissions tracked together, with the reporting to see what is working.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", marginTop: "1.5rem", flexWrap: "wrap" }}>
          <Link className="btn-primary" href="/signup">Start free</Link>
          <Link className="btn-secondary" href="/contact">Talk to us</Link>
        </div>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "1.25rem" }}>
        {FEATURES.map((f) => (
          <div key={f.h} style={{ border: "1px solid var(--border, #eee)", borderRadius: 12, padding: "1.25rem" }}>
            <h2 style={{ fontSize: "1.1rem", marginTop: 0 }}>{f.h}</h2>
            <p style={{ margin: 0, color: "var(--muted, #666)" }}>{f.p}</p>
          </div>
        ))}
      </section>

      <section style={{ marginTop: "3rem" }}>
        <h2>How it works</h2>
        <ol style={{ lineHeight: 1.8 }}>
          {STEPS.map((s) => <li key={s}>{s}</li>)}
        </ol>
      </section>

      <section style={{ marginTop: "3rem", textAlign: "center", padding: "2rem", background: "var(--surface, #f6f7f9)", borderRadius: 12 }}>
        <h2 style={{ marginTop: 0 }}>Ready to move your desk over?</h2>
        <p style={{ color: "var(--muted, #666)" }}>Set up your agency in minutes. No card required to start.</p>
        <Link className="btn-primary" href="/signup">Create your agency account</Link>
      </section>
    </main>
  );
}
