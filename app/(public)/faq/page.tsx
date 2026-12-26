import Link from "next/link";
import { Reveal, TextReveal, Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { faqs, images } from "@/lib/site";

export const metadata = {
  title: "FAQ",
  description: "Answers to common questions about Aurevia's services.",
};

export default function FAQ() {
  return (
    <main>
      <section className="page-hero">
        <img className="hero-bg" src={images.heroFaq} alt="" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <span
          className="starburst"
          aria-hidden
          style={{ top: "16%", right: "9%", zIndex: 0, "--sb-size": "150px", "--sb-op": "0.55" } as React.CSSProperties}
        />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">FAQ</p>
            </Reveal>
            <TextReveal as="h1" text="Questions, answered" />
            <Reveal delay={0.3}>
              <p className="lead">Everything you need to know before you start.</p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap-narrow section">
        {faqs.map((f, i) => (
          <Reveal key={f.q} delay={i * 0.05}>
            <details className="card" style={{ marginBottom: "1rem" }}>
              <summary style={{ cursor: "pointer", fontSize: "1.1rem" }}>
                {f.q}
              </summary>
              <p style={{ marginBottom: 0 }}>{f.a}</p>
            </details>
          </Reveal>
        ))}
      </section>

      <section className="cta-band band-navy">
        <div className="wrap cta-inner">
          <div>
            <TextReveal as="h2" text="Still have a question?" />
            <p>Reach out and a real advisor will get back to you.</p>
          </div>
          <Magnetic>
            <Link className="button lg" href="/contact">
              Get in touch <Arrow />
            </Link>
          </Magnetic>
        </div>
      </section>
    </main>
  );
}
