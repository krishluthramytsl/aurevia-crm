import Link from "next/link";
import { Kinetic } from "@/components/fx";
import { Reveal, Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { process } from "@/lib/site";

export const metadata = { title: "Our approach" };

export default function Approach() {
  return (
    <main>
      <section className="hero-mesh">
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "18%", right: "12%", zIndex: 0, "--sb-size": "200px" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">Our approach</p>
            </Reveal>
            <Kinetic as="h1" text="A clear path, start to offer" />
            <Reveal delay={0.3}>
              <p className="lead">
                No guesswork. Every engagement follows the same deliberate path, and you
                approve the plan before any work begins.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap section editorial">
        <Reveal>
          <p className="eyebrow">The process</p>
        </Reveal>
        <Kinetic as="h2" text="Four steps, fully transparent" />
        <div className="line-list">
          {process.map((step, i) => (
            <Reveal key={step.no} delay={i * 0.05}>
              <div className="line-row" data-cursor>
                <span className="lr-n">{step.no}</span>
                <div>
                  <div className="lr-h">{step.title}</div>
                  <p className="lr-p">{step.body}</p>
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
            <Kinetic as="h2" text="Ready when you are" />
            <p style={{ color: "#cfe6db" }}>Book a consultation and we&apos;ll map your path together.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact" data-cursor>
              Request a consultation <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
