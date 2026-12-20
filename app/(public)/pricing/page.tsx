import Link from "next/link";

export const metadata = {
  title: "Pricing",
  description: "Simple plans for candidates, employers and agencies.",
};

const PLANS = [
  {
    name: "Candidate",
    price: "Free",
    tagline: "Always free for job seekers.",
    features: ["Build your profile", "Apply to jobs", "Track applications & interviews", "Document vault & share links"],
    cta: { label: "Create account", href: "/signup" },
    featured: false,
  },
  {
    name: "Employer",
    price: "On request",
    tagline: "Hire directly, manage your pipeline.",
    features: ["Post jobs", "Candidate pipeline", "Interview scheduling", "Offer management"],
    cta: { label: "Talk to sales", href: "/contact" },
    featured: true,
  },
  {
    name: "Agency",
    price: "On request",
    tagline: "Run your whole desk.",
    features: ["Clients & job orders", "Bench sales", "Submissions & placements", "Revenue reporting"],
    cta: { label: "Talk to sales", href: "/for-agencies" },
    featured: false,
  },
];

export default function Pricing() {
  return (
    <main id="main-content" className="wrap" style={{ maxWidth: 1000, margin: "0 auto", padding: "6rem 1.25rem 4rem" }}>
      <header style={{ textAlign: "center", marginBottom: "3rem" }}>
        <h1 style={{ fontSize: "2.4rem", margin: 0 }}>Pricing</h1>
        <p style={{ color: "var(--muted, #666)", fontSize: "1.1rem" }}>Free for candidates. Flexible plans for employers and agencies.</p>
      </header>

      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1.5rem" }}>
        {PLANS.map((p) => (
          <div
            key={p.name}
            style={{
              border: p.featured ? "2px solid var(--accent, #2b59ff)" : "1px solid var(--border, #eee)",
              borderRadius: 14,
              padding: "1.75rem",
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
          >
            <div>
              <h2 style={{ margin: 0 }}>{p.name}</h2>
              <p style={{ margin: "0.25rem 0 0", color: "var(--muted, #666)" }}>{p.tagline}</p>
            </div>
            <div style={{ fontSize: "1.8rem", fontWeight: 700 }}>{p.price}</div>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
              {p.features.map((f) => <li key={f}>✓ {f}</li>)}
            </ul>
            <Link className={p.featured ? "btn-primary" : "btn-secondary"} href={p.cta.href}>{p.cta.label}</Link>
          </div>
        ))}
      </section>

      <p style={{ textAlign: "center", marginTop: "2.5rem", color: "var(--muted, #666)" }}>
        Questions about pricing? <Link href="/contact">Get in touch</Link>.
      </p>
    </main>
  );
}
