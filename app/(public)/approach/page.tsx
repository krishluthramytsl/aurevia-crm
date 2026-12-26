import Link from "next/link";
import { Reveal, TextReveal, Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { process, images } from "@/lib/site";

export const metadata = { title: "Our approach" };

export default function Approach() {
  return (
    <main>
      <section className="page-hero">
        <img className="hero-bg" src={images.heroApproach} alt="" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "9%", zIndex: 0, "--sb-size": "150px", "--sb-op": "0.55" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">Our approach</p>
            </Reveal>
            <TextReveal as="h1" text="A clear path, start to offer" />
            <Reveal delay={0.3}>
              <p className="lead">
                No guesswork. Every engagement follows the same deliberate path, and
                you approve the plan before any work begins.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section">
        <div className="section-head">
          <Reveal>
            <p className="eyebrow">The process</p>
          </Reveal>
          <TextReveal as="h2" text="Four steps, fully transparent" />
        </div>
        <ol className="steps">
          {process.map((step, i) => (
            <Reveal as="li" key={step.no} delay={i * 0.08}>
              <span className="no">{step.no}</span>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </Reveal>
          ))}
        </ol>
      </section>

      <section className="cta-band band-navy">
        <div className="wrap cta-inner">
          <div>
            <TextReveal as="h2" text="Ready when you are" />
            <p>Book a consultation and we&apos;ll map your path together.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact">
              Request a consultation <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
