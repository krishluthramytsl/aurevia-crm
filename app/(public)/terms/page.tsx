import Link from "next/link";
import { Reveal, TextReveal } from "@/components/motion";

export const metadata = {
  title: "Terms of service",
  description: "The terms that govern your use of the platform.",
};

const SECTIONS: { h: string; p: string }[] = [
  { h: "1. Acceptance", p: "By creating an account or using the platform you agree to these terms. If you use the platform on behalf of an organisation, you confirm you are authorised to bind that organisation." },
  { h: "2. Who can use the platform", p: "You must be able to form a legally binding contract. Candidates use the platform to find work; employers and agencies use it to find and manage talent. You are responsible for activity under your account." },
  { h: "3. Your content", p: "You keep ownership of the information you submit — your profile, documents, job posts and messages. You grant us a licence to host and process it so we can provide the service. Do not upload content you have no right to share." },
  { h: "4. Acceptable use", p: "Do not post false information, scrape the platform, attempt to breach security, charge candidates unlawful fees, or use the platform to discriminate unlawfully. We may suspend accounts that break these rules." },
  { h: "5. Fees", p: "Some features are paid. Fees, billing cycles and refunds are described at the point of purchase. Taxes may apply." },
  { h: "6. Privacy", p: "Our handling of personal data is described in the privacy notice. Using the platform means you have read it." },
  { h: "7. Availability and changes", p: "We aim for high availability but do not guarantee uninterrupted service. We may change or discontinue features, and will give reasonable notice of material changes to these terms." },
  { h: "8. Liability", p: "The platform is provided \u201cas is\u201d. To the extent the law allows, we are not liable for indirect or consequential loss, and our total liability is limited to the fees you paid in the preceding 12 months." },
  { h: "9. Termination", p: "You may close your account at any time. We may suspend or end access for breach of these terms. Some obligations survive termination." },
  { h: "10. Contact", p: "Questions about these terms can be raised through our contact page." },
];

export default function Terms() {
  return (
    <main>
      <section className="hero-mesh" style={{ minHeight: "clamp(320px, 42vh, 420px)" }}>
        <span className="mesh" aria-hidden />
        <span className="mesh-grid" aria-hidden />
        <div className="wrap">
          <div className="hero-inner">
            <Reveal>
              <p className="hero-eyebrow">Legal</p>
            </Reveal>
            <TextReveal as="h1" text="Terms of service" />
            <Reveal delay={0.25}>
              <p className="lead">Please read these terms carefully before using the platform.</p>
            </Reveal>
          </div>
        </div>
      </section>
      <div className="wrap-narrow section">
        {SECTIONS.map((s) => (
          <Reveal as="section" key={s.h}>
            <h2 style={{ fontSize: "1.15rem", marginTop: "1.6rem" }}>{s.h}</h2>
            <p style={{ lineHeight: 1.7 }}>{s.p}</p>
          </Reveal>
        ))}
        <p style={{ marginTop: "2rem" }}>
          See also our <Link className="text-link" href="/privacy">privacy notice</Link> and{" "}
          <Link className="text-link" href="/contact">contact page</Link>.
        </p>
      </div>
    </main>
  );
}
