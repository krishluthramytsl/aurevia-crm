import Link from "next/link";

export const metadata = {
  title: "How it works",
  description: "How candidates, employers and agencies use the platform.",
};

const CANDIDATE = [
  "Create a free profile and upload your CV.",
  "Browse and apply to jobs in under a minute.",
  "Track applications, interviews and offers in one place.",
  "Get notified the moment something changes.",
];
const EMPLOYER = [
  "Post a role and define what you need.",
  "Review matched candidates and shortlist.",
  "Schedule interviews and collect scorecards.",
  "Send and manage offers to close.",
];

export default function HowItWorks() {
  return (
    <main id="main-content" className="wrap" style={{ maxWidth: 860, margin: "0 auto", padding: "6rem 1.25rem 4rem" }}>
      <header style={{ textAlign: "center", marginBottom: "3rem" }}>
        <h1 style={{ fontSize: "2.4rem", margin: 0 }}>How it works</h1>
        <p style={{ color: "var(--muted, #666)", fontSize: "1.1rem" }}>One platform for job seekers and the teams hiring them.</p>
      </header>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "2rem" }}>
        <section>
          <h2>For candidates</h2>
          <ol style={{ lineHeight: 1.8 }}>{CANDIDATE.map((s) => <li key={s}>{s}</li>)}</ol>
          <Link className="btn-primary" href="/signup">Create your profile</Link>
        </section>
        <section>
          <h2>For employers &amp; agencies</h2>
          <ol style={{ lineHeight: 1.8 }}>{EMPLOYER.map((s) => <li key={s}>{s}</li>)}</ol>
          <Link className="btn-secondary" href="/employers">Hire with us</Link>
        </section>
      </div>
    </main>
  );
}
