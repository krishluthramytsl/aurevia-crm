import { site } from "@/lib/site";
import { Reveal, TextReveal } from "@/components/motion";

export const metadata = { title: "Privacy notice" };

const SECTIONS = [
  {
    h: "What we collect",
    p: "Account details (name, email), the information you add to your profile and applications, documents you upload, and records of your activity on the platform.",
  },
  {
    h: "Why we use it",
    p: "To create and run your account, match you with services and roles, communicate about your applications, and meet legal obligations. We rely on your consent for optional marketing and for making your profile discoverable to employers.",
  },
  {
    h: "Your choices",
    p: "You can change your marketing and discoverability choices at any time from your account, and you can set cookie preferences from the banner. You can ask us to access, correct or delete your data, subject to records we must keep by law. Each consent decision is recorded with the version of this notice in force at the time.",
  },
  {
    h: "Children's data",
    p: "Our services are intended for people aged 18 and over. We do not knowingly create accounts for, or process the personal data of, children. If we learn that we hold a child's data without a verifiable lawful basis, we will delete it.",
  },
  {
    h: "Grievance officer",
    p: "Under the Digital Personal Data Protection Act 2023 you may raise a grievance with our Grievance Officer, who will respond within statutory timelines. Use the contact email below and mark your message for the Grievance Officer.",
  },
];

export default function Privacy() {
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
            <TextReveal as="h1" text="Privacy notice" />
            <Reveal delay={0.25}>
              <p className="lead">
                How {site.name} handles your personal data. This is a summary; contact us for the full policy.
              </p>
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
        <Reveal as="section">
          <h2 style={{ fontSize: "1.15rem", marginTop: "1.6rem" }}>Contact</h2>
          <p style={{ lineHeight: 1.7 }}>
            For any privacy request, email{" "}
            <a className="text-link" href={`mailto:${site.email}`}>{site.email}</a>.
          </p>
        </Reveal>
      </div>
    </main>
  );
}
