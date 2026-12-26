import Link from "next/link";
import { Kinetic, Spotlight } from "@/components/fx";
import { Reveal, Magnetic } from "@/components/motion";
import { Arrow } from "@/components/icons";
import { faqs } from "@/lib/site";

export const metadata = {
  title: "FAQ",
  description: "Answers to common questions about Aurevia's services.",
};

export default function FAQ() {
  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  return (
    <main>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <section className="hero-mesh hero-outline" style={{ minHeight: "clamp(440px, 58vh, 560px)", textAlign: "center" }}>
        <span className="mesh" aria-hidden />
        <span className="ho-word" aria-hidden>FAQ</span>
        <div className="wrap">
          <div className="hero-inner" style={{ maxWidth: "none", margin: "0 auto", position: "relative" }}>
            <Reveal>
              <p className="hero-eyebrow" style={{ justifyContent: "center" }}>Questions &amp; answers</p>
            </Reveal>
            <Kinetic as="h1" text="Everything, before you start" />
          </div>
        </div>
      </section>

      <Spotlight>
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
      </Spotlight>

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
