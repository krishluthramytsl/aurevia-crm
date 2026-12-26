import Link from "next/link";
import { Reveal, TextReveal, Magnetic, CountUp } from "@/components/motion";
import { Arrow, Target, Growth, Spark } from "@/components/icons";
import { site, stats, images } from "@/lib/site";

export const metadata = { title: "About us" };

const values = [
  {
    Icon: Target,
    title: "Talent first",
    body: "We connect people with real opportunities — not job-board noise. Every candidate gets a plan built around their goals.",
  },
  {
    Icon: Growth,
    title: "Rise and rule",
    body: "The U.S. tech market is competitive. We prepare candidates to stand out and win the roles they're aiming for.",
  },
  {
    Icon: Spark,
    title: "Smart recruitment",
    body: "AI-informed matching and hands-on career support, so the right talent reaches the right employer faster.",
  },
];

export default function About() {
  return (
    <main>
      <section className="page-hero">
        <img className="hero-bg" src={images.heroAbout} alt="" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "9%", zIndex: 0, "--sb-size": "150px", "--sb-op": "0.55" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">About {site.name}</p>
            </Reveal>
            <TextReveal as="h1" text="Powering careers to rise and rule" />
            <Reveal delay={0.3}>
              <p className="lead">{site.intro}</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="media-split">
          <div>
            <Reveal>
              <p className="eyebrow">Who we are</p>
            </Reveal>
            <TextReveal as="h2" text="Staffing meets career consulting" />
            <Reveal delay={0.15}>
              <p style={{ fontSize: "1.08rem", color: "var(--ink)" }}>
                {site.name} is a US staffing and AI tech career consulting firm based
                in {site.location}. We focus on career preparation for technology
                professionals pursuing roles in the United States — from refining a
                résumé and LinkedIn profile to technical training and interview
                preparation.
              </p>
            </Reveal>
            <Reveal delay={0.25}>
              <p>
                {site.subIntro} We pair smart, AI-informed recruitment with hands-on
                human guidance, so talent and opportunity meet faster — and both
                candidates and employers move with confidence.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.15}>
            <figure className="media-figure" style={{ margin: 0 }}>
              <img src={images.about} alt="The Aurevia team at work" />
            </figure>
          </Reveal>
        </div>
      </section>

      <section className="band-navy">
        <div className="wrap section tight">
          <div className="stats">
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

      <section className="wrap section">
        <div className="section-head">
          <Reveal>
            <p className="eyebrow">What drives us</p>
          </Reveal>
          <TextReveal as="h2" text="Our values" />
        </div>
        <div className="focus-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          {values.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.08}>
              <article className="focus-item">
                <span className="ic">
                  <v.Icon width={24} height={24} />
                </span>
                <h3>{v.title}</h3>
                <p>{v.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="cta-band band-navy">
        <div className="wrap cta-inner">
          <div>
            <TextReveal as="h2" text="Let's build your next move" />
            <p>Start with a conversation — no pressure, no obligation.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact">
              Start your service <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
