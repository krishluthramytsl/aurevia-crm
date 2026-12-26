import Link from "next/link";
import { Kinetic, Spotlight, HoverPreviewList } from "@/components/fx";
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
      <Spotlight>
        <section className="hero-mesh hero-split" style={{ minHeight: "clamp(480px, 70vh, 680px)" }}>
          <span className="mesh" aria-hidden />
          <span className="mesh-grid" aria-hidden />
          <div className="wrap">
            <div className="hero-split-grid">
              <div className="hero-inner" style={{ maxWidth: "none" }}>
                <Reveal>
                  <p className="hero-eyebrow">For Employers</p>
                </Reveal>
                <Kinetic as="h1" text="Hire technology talent, faster" />
                <Reveal delay={0.3}>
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
              <Reveal delay={0.2}>
                <div className="hs-meta">
                  <div className="hm"><b>Vetted</b><span>finalists only</span></div>
                  <div className="hm"><b>48h</b><span>first response</span></div>
                  <div className="hm"><b>Lower</b><span>hiring risk</span></div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>
      </Spotlight>

      <section className="wrap section editorial">
        <Reveal>
          <p className="eyebrow">Why Aurevia</p>
        </Reveal>
        <Kinetic as="h2" text="Built to de-risk hiring" />
        <HoverPreviewList items={employerPoints.map((p) => ({ title: p.title, body: p.body }))} />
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
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))",
            gap: "clamp(1.6rem, 4vw, 3rem)",
            marginTop: "clamp(2rem, 5vw, 3.5rem)",
          }}
        >
          {models.map((m, i) => (
            <Reveal key={m.name} delay={i * 0.1}>
              <div style={{ borderTop: "2px solid var(--gold-deep)", paddingTop: "1.4rem" }} data-cursor>
                <span className="hp-index" style={{ fontSize: "clamp(2.4rem,5vw,4rem)" }}>{String(i + 1).padStart(2, "0")}</span>
                <h3 style={{ fontSize: "clamp(1.4rem,2.4vw,1.9rem)", marginTop: "0.6rem" }}>{m.name}</h3>
                <p style={{ marginTop: "0.6rem" }}>{m.body}</p>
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
