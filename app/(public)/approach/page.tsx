import Link from "next/link";
import { Kinetic, StickySteps } from "@/components/fx";
import { Reveal, Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { process } from "@/lib/site";

export const metadata = { title: "Our approach" };

export default function Approach() {
  return (
    <main>
      <section className="hero-mesh hero-outline" style={{ minHeight: "clamp(460px, 64vh, 620px)" }}>
        <span className="mesh" aria-hidden />
        <span className="ho-word" aria-hidden>PROCESS</span>
        <div className="wrap">
          <div className="hero-inner" style={{ position: "relative" }}>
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

      <section className="wrap section">
        <StickySteps steps={process.map((p) => ({ no: p.no, title: p.title, body: p.body }))} />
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
