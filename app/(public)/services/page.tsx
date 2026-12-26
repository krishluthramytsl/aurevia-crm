import Link from "next/link";
import { Suspense } from "react";
import { ServiceList } from "@/components/service-list";
import { Reveal, TextReveal, Magnetic } from "@/components/motion";
import { Arrow, Check } from "@/components/icons";
import { images } from "@/lib/site";

export const metadata = { title: "Services" };

const promises = [
  "A working session to map your target roles and timeline",
  "A clear scope with milestones you approve before any work begins",
  "Hands-on delivery with a dedicated advisor",
  "Progress and next actions tracked in your candidate portal",
];

export default function Services() {
  return (
    <main>
      <section className="page-hero">
        <img className="hero-bg" src={images.heroServices} alt="" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "9%", zIndex: 0, "--sb-size": "150px", "--sb-op": "0.55" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">Career services</p>
            </Reveal>
            <TextReveal as="h1" text="The right support, matched to your goal" />
            <Reveal delay={0.3}>
              <p className="lead">
                A focused set of engagements that move you from where you are to the
                U.S. tech role you want. Choose one, or let an advisor recommend a
                path.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <Reveal>
            <p className="eyebrow">What we offer</p>
          </Reveal>
          <TextReveal as="h2" text="Explore our services" />
        </div>
        <div style={{ marginTop: "2.6rem" }}>
          <Suspense fallback={<p>Loading services…</p>}>
            <ServiceList numbered />
          </Suspense>
        </div>
      </section>

      <section className="band">
        <div className="wrap section">
          <div className="media-split">
            <div>
              <Reveal>
                <p className="eyebrow">Every engagement</p>
              </Reveal>
              <TextReveal as="h2" text="What you can expect" />
              <Reveal delay={0.2}>
                <p>
                  No guesswork and no surprises. Every service follows the same
                  deliberate path, with clear deliverables you sign off on.
                </p>
              </Reveal>
              <ul className="check-list">
                {promises.map((p, i) => (
                  <Reveal as="li" key={p} delay={i * 0.06}>
                    <Check width={20} height={20} />
                    <span>{p}</span>
                  </Reveal>
                ))}
              </ul>
            </div>
            <Reveal delay={0.15}>
              <figure className="media-figure" style={{ margin: 0 }}>
                <img src={images.focus} alt="Advisors reviewing a candidate plan" />
              </figure>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="cta-band band-navy">
        <div className="wrap cta-inner">
          <div>
            <TextReveal as="h2" text="Not sure which fits?" />
            <p>Tell us your goals and we&apos;ll recommend the right path.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact">
              Talk to an advisor <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
