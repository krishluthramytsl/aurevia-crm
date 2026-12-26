import Link from "next/link";
import { Kinetic } from "@/components/fx";
import { Reveal, Magnetic, CountUp } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { employerPoints, stats } from "@/lib/site";

export const metadata = {
  title: "For Employers",
  description:
    "Contract, contract-to-hire and direct placement of vetted technology talent for U.S. employers.",
};

const models = [
  { name: "Contract", body: "Flexible, project-based technology talent you can scale up or down fast." },
  { name: "Contract-to-hire", body: "Trial the fit on contract, then convert top performers to full-time." },
  { name: "Direct hire", body: "Permanent placement of vetted candidates, sourced and screened end to end." },
];

export default function Employers() {
  return (
    <main>
      <section className="hero-mesh">
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "11%", zIndex: 0, "--sb-size": "210px" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">For Employers</p>
            </Reveal>
            <Kinetic as="h1" text="Hire technology talent, faster" />
            <Reveal delay={0.3}>
              <p className="lead">
                Vetted candidates matched to your stack and timeline. We source, screen
                and coordinate — your team meets only qualified finalists.
              </p>
            </Reveal>
            <Reveal delay={0.45}>
              <div className="hero-actions">
                <Magnetic>
                  <Link className="button lg" href="/contact" data-cursor>
                    Request talent <Arrow />
                  </Link>
                </Magnetic>
                <Link className="button ghost lg" href="/services/employer-solutions" data-cursor>
                  Employer solutions
                </Link>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section editorial">
        <Reveal>
          <p className="eyebrow">Why Aurevia</p>
        </Reveal>
        <Kinetic as="h2" text="Built to de-risk hiring" />
        <div className="line-list">
          {employerPoints.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.05}>
              <div className="line-row" data-cursor>
                <span className="lr-n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="lr-h">{p.title}</div>
                  <p className="lr-p">{p.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="band-navy" style={{ position: "relative", overflow: "hidden" }}>
        <span className="mesh" aria-hidden style={{ opacity: 0.55 }} />
        <div className="wrap section">
          <div className="kpi-row">
            {stats.map((s, i) => (
              <Reveal key={s.label} delay={i * 0.08}>
                <div className="kpi">
                  <div className="kpi-v">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </div>
                  <div className="kpi-l">{s.label}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap section editorial">
        <Reveal>
          <p className="eyebrow">Engagement models</p>
        </Reveal>
        <Kinetic as="h2" text="Hire the way that fits" />
        <div className="line-list">
          {models.map((m, i) => (
            <Reveal key={m.name} delay={i * 0.05}>
              <div className="line-row" data-cursor>
                <span className="lr-n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="lr-h">{m.name}</div>
                  <p className="lr-p">{m.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="band-navy" style={{ position: "relative", overflow: "hidden" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="wrap cta-inner">
          <div className="editorial">
            <Kinetic as="h2" text="Tell us what you're hiring for" />
            <p style={{ color: "#cfe6db" }}>Share the role and we&apos;ll come back with a shortlist.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact" data-cursor>
              Request talent <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
