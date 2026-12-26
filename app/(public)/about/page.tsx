import Link from "next/link";
import { Kinetic, ParallaxY } from "@/components/fx";
import { Reveal, Magnetic, CountUp, ImageReveal } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { site, stats, images } from "@/lib/site";

export const metadata = { title: "About us" };

const values = [
  {
    title: "Talent first",
    body: "We connect people with real opportunities — not job-board noise. Every candidate gets a plan built around their goals.",
  },
  {
    title: "Rise and rule",
    body: "The U.S. tech market is competitive. We prepare candidates to stand out and win the roles they're aiming for.",
  },
  {
    title: "Smart recruitment",
    body: "AI-informed matching and hands-on career support, so the right talent reaches the right employer faster.",
  },
];

export default function About() {
  return (
    <main>
      <section className="hero-mesh">
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "11%", zIndex: 0, "--sb-size": "200px" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">About {site.name}</p>
            </Reveal>
            <Kinetic as="h1" text="Powering careers to rise and rule" />
            <Reveal delay={0.3}>
              <p className="lead">{site.intro}</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="media-split">
          <div className="editorial">
            <Reveal>
              <p className="eyebrow">Who we are</p>
            </Reveal>
            <Kinetic as="h2" text="Staffing meets career consulting" />
            <Reveal delay={0.15}>
              <p style={{ fontSize: "1.08rem", color: "var(--ink)" }}>
                {site.name} is a US staffing and AI tech career consulting firm based in{" "}
                {site.location}. We focus on career preparation for technology
                professionals pursuing roles in the United States — from refining a
                résumé and LinkedIn profile to technical training and interview preparation.
              </p>
            </Reveal>
            <Reveal delay={0.25}>
              <p>
                {site.subIntro} We pair smart, AI-informed recruitment with hands-on
                human guidance, so talent and opportunity meet faster.
              </p>
            </Reveal>
          </div>
          <ParallaxY distance={60}>
            <ImageReveal src={images.about} alt="The Aurevia team at work" className="media-figure" />
          </ParallaxY>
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
          <p className="eyebrow">What drives us</p>
        </Reveal>
        <Kinetic as="h2" text="Our values" />
        <div className="line-list">
          {values.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.05}>
              <div className="line-row" data-cursor>
                <span className="lr-n">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <div className="lr-h">{v.title}</div>
                  <p className="lr-p">{v.body}</p>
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
            <Kinetic as="h2" text="Let's build your next move" />
            <p style={{ color: "#cfe6db" }}>Start with a conversation — no pressure, no obligation.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact" data-cursor>
              Start your service <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
