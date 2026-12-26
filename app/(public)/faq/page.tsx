import Link from "next/link";
import { Kinetic } from "@/components/fx";
import { Reveal, Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { faqs } from "@/lib/site";

export const metadata = {
  title: "FAQ",
  description: "Answers to common questions about Aurevia's services.",
};

export default function FAQ() {
  return (
    <main>
      <section className="hero-mesh" style={{ minHeight: "clamp(440px, 60vh, 580px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "20%", right: "13%", zIndex: 0, "--sb-size": "180px" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">FAQ</p>
            </Reveal>
            <Kinetic as="h1" text="Questions, answered" />
            <Reveal delay={0.3}>
              <p className="lead">Everything you need to know before you start.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap-narrow section">
        {faqs.map((f, i) => (
          <Reveal key={f.q} delay={i * 0.04}>
            <details className="faq-item" data-cursor>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          </Reveal>
        ))}
      </section>

      <section className="band-navy" style={{ position: "relative", overflow: "hidden" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="wrap cta-inner">
          <div className="editorial">
            <Kinetic as="h2" text="Still have a question?" />
            <p style={{ color: "#cfe6db" }}>Reach out and a real advisor will get back to you.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact" data-cursor>
              Get in touch <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
