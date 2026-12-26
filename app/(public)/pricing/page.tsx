import Link from "next/link";
import { Reveal, TextReveal } from "@/components/motion";
import { Arrow, Check } from "@/components/icons";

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
    <main>
      <section className="hero-mesh" style={{ minHeight: "clamp(420px, 56vh, 560px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "20%", right: "14%", zIndex: 0, "--sb-size": "170px", "--sb-op": "0.6" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">Pricing</p>
            </Reveal>
            <TextReveal as="h1" text="Free for candidates. Flexible for teams." />
            <Reveal delay={0.3}>
              <p className="lead">
                No cost to job seekers, ever. Employers and agencies pay only for what
                they need — talk to us and we&apos;ll scope it with you.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="grid cols-3">
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1}>
              <article
                className="card"
                style={
                  p.featured
                    ? { borderColor: "var(--gold-deep)", boxShadow: "var(--shadow-card)" }
                    : undefined
                }
              >
                {p.featured && (
                  <span className="pc-tag" style={{ position: "absolute", top: "1.2rem", right: "1.2rem", margin: 0 }}>
                    Popular
                  </span>
                )}
                <h3>{p.name}</h3>
                <p style={{ marginTop: "0.3rem" }}>{p.tagline}</p>
                <div
                  className="stat-value"
                  style={{ fontSize: "2.2rem", fontWeight: 800, letterSpacing: "-0.02em", color: "var(--ink)", margin: "0.6rem 0 1rem" }}
                >
                  {p.price}
                </div>
                <ul className="check-list" style={{ marginTop: 0 }}>
                  {p.features.map((f) => (
                    <li key={f}>
                      <Check width={20} height={20} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link className={p.featured ? "button" : "button ghost"} href={p.cta.href} style={{ marginTop: "1.6rem", width: "100%" }}>
                  {p.cta.label} <Arrow />
                </Link>
              </article>
            </Reveal>
          ))}
        </div>
        <p style={{ textAlign: "center", marginTop: "2.5rem", color: "var(--muted)" }}>
          Questions about pricing? <Link className="text-link" href="/contact">Get in touch</Link>.
        </p>
      </section>
    </main>
  );
}
