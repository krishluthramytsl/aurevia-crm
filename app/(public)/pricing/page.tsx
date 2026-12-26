import Link from "next/link";
import { Spotlight, Kinetic } from "@/components/fx";
import { Reveal } from "@/components/motion";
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
      <section className="hero-mesh hero-outline" style={{ minHeight: "clamp(440px, 58vh, 560px)", textAlign: "center" }}>
        <span className="mesh" aria-hidden />
        <span className="ho-word" aria-hidden>PLANS</span>
        <div className="wrap">
          <div className="hero-inner" style={{ maxWidth: "none", margin: "0 auto", position: "relative" }}>
            <Reveal>
              <p className="hero-eyebrow" style={{ justifyContent: "center" }}>Pricing</p>
            </Reveal>
            <Kinetic as="h1" text="Free for candidates" />
            <Reveal delay={0.3}>
              <p className="lead" style={{ marginInline: "auto" }}>
                No cost to job seekers, ever. Employers and agencies pay only for what
                they need — talk to us and we&apos;ll scope it with you.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <Spotlight><section className="wrap section">
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
            gap: "clamp(1.6rem, 4vw, 3.5rem)",
          }}
        >
          {PLANS.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.1}>
              <div
                style={{
                  paddingTop: "1.6rem",
                  borderTop: `2px solid ${p.featured ? "var(--gold-deep)" : "var(--border-strong)"}`,
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                  <h3 style={{ fontSize: "1.3rem" }}>{p.name}</h3>
                  {p.featured && <span className="lr-n">Popular</span>}
                </div>
                <p style={{ marginTop: "0.3rem" }}>{p.tagline}</p>
                <div style={{ fontSize: "clamp(2.4rem,5vw,3.2rem)", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--ink)", margin: "0.8rem 0 1.4rem" }}>
                  {p.price}
                </div>
                <ul className="check-list" style={{ marginTop: 0, flex: 1 }}>
                  {p.features.map((f) => (
                    <li key={f}>
                      <Check width={20} height={20} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Link className={p.featured ? "button" : "button ghost"} href={p.cta.href} style={{ marginTop: "1.8rem", width: "100%" }} data-cursor>
                  {p.cta.label} <Arrow />
                </Link>
              </div>
            </Reveal>
          ))}
        </div>
        <p style={{ textAlign: "center", marginTop: "2.5rem", color: "var(--muted)" }}>
          Questions about pricing? <Link className="text-link" href="/contact">Get in touch</Link>.
        </p>
      </section></Spotlight>
    </main>
  );
}
