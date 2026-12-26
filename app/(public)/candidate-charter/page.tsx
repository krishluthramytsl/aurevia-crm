import Link from "next/link";
import { Reveal, TextReveal } from "@/components/motion";
import { images } from "@/lib/site";

export const metadata = {
  title: "Candidate Charter",
  description:
    "Aurevia never charges candidates. Our commitments on fees, data, and fair treatment for every jobseeker in India.",
};

const PROMISES: { title: string; body: string }[] = [
  {
    title: "We never charge candidates",
    body: "No registration fee, security deposit, training fee, or processing charge — ever. Our fees are paid by employers and client companies only. Any listing that asks you for money is fraudulent; report it to us.",
  },
  {
    title: "Your data is yours",
    body: "You can export or delete your data at any time from your portal. We follow the Digital Personal Data Protection Act, 2023, and store only what a hiring process needs.",
  },
  {
    title: "No raw Aadhaar storage",
    body: "If identity verification is required, we validate and keep only a masked reference (last four digits). We never store your full Aadhaar number.",
  },
  {
    title: "Transparent job listings",
    body: "Job posts are screened for scam patterns and moderated. Pay ranges, employer names, and roles are shown as given by the employer.",
  },
  {
    title: "Fair, non-discriminatory process",
    body: "Blind-review tools let recruiters assess you on skills and experience, not personal identity. You are judged on fit for the role.",
  },
  {
    title: "You control contact",
    body: "We keep hiring conversations on-platform. A recruiter pushing you to WhatsApp or Telegram to pay or share documents is a red flag.",
  },
];

export default function CandidateCharter() {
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
              <p className="hero-eyebrow">Candidate Charter</p>
            </Reveal>
            <TextReveal as="h1" text="You never pay to get hired" />
            <Reveal delay={0.3}>
              <p className="lead">
                Our promises to every candidate on Aurevia. If anyone breaks them in our name, tell us.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      <section className="wrap-narrow section">
        {PROMISES.map((p, i) => (
          <Reveal key={p.title} delay={i * 0.05}>
            <div className="card" style={{ marginBottom: "1rem" }}>
              <h2 style={{ fontSize: "1.15rem", marginTop: 0 }}>{p.title}</h2>
              <p style={{ marginBottom: 0 }}>{p.body}</p>
            </div>
          </Reveal>
        ))}

        <Reveal>
          <p style={{ marginTop: "2rem" }}>
            Spotted a listing that asks for money or breaks this charter?{" "}
            <Link className="text-link" href="/contact">
              Report it to us
            </Link>
            .
          </p>
        </Reveal>
      </section>
    </main>
  );
}
