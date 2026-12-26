import Link from "next/link";
import { Reveal, TextReveal, Magnetic, CountUp } from "@/components/motion";
import { Arrow, Briefcase, Gauge, Target } from "@/components/icons";
import { employerPoints, stats, images, placements } from "@/lib/site";

export const metadata = {
  title: "For Employers",
  description:
    "Contract, contract-to-hire and direct placement of vetted technology talent for U.S. employers.",
};

const models = [
  {
    Icon: Briefcase,
    name: "Contract",
    body: "Flexible, project-based technology talent you can scale up or down fast.",
  },
  {
    Icon: Gauge,
    name: "Contract-to-hire",
    body: "Trial the fit on contract, then convert top performers to full-time.",
  },
  {
    Icon: Target,
    name: "Direct hire",
    body: "Permanent placement of vetted candidates, sourced and screened end to end.",
  },
];

export default function Employers() {
  return (
    <main>
      <section className="page-hero">
        <img className="hero-bg" src={images.heroEmployers} alt="" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "9%", zIndex: 0, "--sb-size": "150px", "--sb-op": "0.55" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">For Employers</p>
            </Reveal>
            <TextReveal as="h1" text="Hire technology talent, faster" />
            <Reveal delay={0.3}>
              <p className="lead">
                Vetted candidates matched to your stack and timeline. We source,
                screen and coordinate — your team meets only qualified finalists.
              </p>
            </Reveal>
            <Reveal delay={0.45}>
              <div className="hero-actions">
                <Magnetic>
                  <Link className="button lg" href="/contact">
                    Request talent <Arrow />
                  </Link>
                </Magnetic>
                <Link className="button ghost lg" href="/services/employer-solutions">
                  Employer solutions
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <Reveal>
            <p className="eyebrow">Why Aurevia</p>
          </Reveal>
          <TextReveal as="h2" text="Built to de-risk hiring" />
        </div>
        <div className="grid cols-2" style={{ marginTop: "2.6rem" }}>
          {employerPoints.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <article className="card">
                <div className="num">{String(i + 1).padStart(2, "0")}</div>
                <h3>{p.title}</h3>
                <p>{p.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="band">
        <div className="wrap section">
          <div className="section-head">
            <Reveal>
              <p className="eyebrow">Engagement models</p>
            </Reveal>
            <TextReveal as="h2" text="Hire the way that fits" />
          </div>
          <div className="focus-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
            {models.map((m, i) => (
              <Reveal key={m.name} delay={i * 0.08}>
                <article className="focus-item">
                  <span className="ic">
                    <m.Icon width={24} height={24} />
                  </span>
                  <h3>{m.name}</h3>
                  <p>{m.body}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Placements + stats */}
      <section className="band-navy">
        <div className="wrap section">
          <div className="section-head">
            <Reveal>
              <p className="eyebrow">Proven results</p>
            </Reveal>
            <TextReveal as="h2" text="Recent placements" />
          </div>
          <div className="photo-grid">
            {placements.map((p, i) => (
              <Reveal key={p.role} delay={i * 0.1}>
                <article className="photo-card">
                  <img src={p.image} alt="" aria-hidden />
                  <div className="pc-body">
                    <span className="pc-tag">{p.tag}</span>
                    <h3>{p.role}</h3>
                    <p>{p.detail}</p>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
          <div className="stats" style={{ marginTop: "3rem" }}>
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08}>
                <div className="stat">
                  <div className="value">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </div>
                  <div className="label">{s.label}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-band band-navy">
        <div className="wrap cta-inner">
          <div>
            <TextReveal as="h2" text="Tell us what you're hiring for" />
            <p>Share the role and we&apos;ll come back with a shortlist.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact">
              Request talent <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
